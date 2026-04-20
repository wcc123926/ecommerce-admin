import Link from "next/link";
import { ZoomIn, Loader2, CheckCircle, XCircle, Package } from "lucide-react";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatAmount } from "@/helpers/formatAmount";

import { OrderBadgeVariants } from "@/constants/badge";
import { Order, OrderStatus } from "@/services/orders/types";
import { SkeletonColumn } from "@/types/skeleton";
import { HasPermission } from "@/hooks/use-authorization";

import { changeOrderStatus } from "@/actions/orders/changeOrderStatus";
import { PrintInvoiceButton } from "./PrintInvoiceButton";

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const getStatusLabel = (status: OrderStatus): string => {
  const option = STATUS_OPTIONS.find((o) => o.value === status);
  return option ? option.label : status;
};

const QUICK_ACTIONS: {
  status: OrderStatus;
  label: string;
  icon: React.ReactNode;
  variant: "default" | "secondary" | "destructive" | "outline";
  showForStatus: OrderStatus[];
}[] = [
  {
    status: "processing",
    label: "Start Processing",
    icon: <Package className="size-4" />,
    variant: "default",
    showForStatus: ["pending"],
  },
  {
    status: "delivered",
    label: "Mark Delivered",
    icon: <CheckCircle className="size-4" />,
    variant: "outline",
    showForStatus: ["pending", "processing"],
  },
  {
    status: "cancelled",
    label: "Cancel Order",
    icon: <XCircle className="size-4" />,
    variant: "destructive",
    showForStatus: ["pending", "processing"],
  },
];

function QuickActionButton({
  order,
  action,
  queryKey,
}: {
  order: Order;
  action: (typeof QUICK_ACTIONS)[0];
  queryKey: string;
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const isCancelAction = action.variant === "destructive";
  const targetStatusLabel = getStatusLabel(action.status);

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await changeOrderStatus(order.id, action.status);

      if ("dbError" in result) {
        toast.error(result.dbError);
      } else {
        toast.success(`1 order updated to "${targetStatusLabel}"`, {
          position: "top-center",
        });
        queryClient.invalidateQueries({ queryKey: [queryKey] });
        setIsDialogOpen(false);
      }
    });
  };

  if (!action.showForStatus.includes(order.status)) {
    return null;
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={action.variant}
            size="sm"
            className="h-8 px-2"
            onClick={() => setIsDialogOpen(true)}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              action.icon
            )}
            <span className="ml-1 hidden sm:inline">{action.label}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{action.label}</p>
        </TooltipContent>
      </Tooltip>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader className="mb-4">
            <AlertDialogTitle>
              {isCancelAction ? "Cancel Order" : "Update Order Status"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isCancelAction ? (
                <>
                  Are you sure you want to cancel order{" "}
                  <strong>{order.invoice_no}</strong>? This action cannot be
                  undone.
                </>
              ) : (
                <>
                  You are about to update the status of 1 selected order.
                  Please confirm the new status below.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {!isCancelAction && (
            <div className="py-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-md">
                <span className="text-sm text-muted-foreground">
                  New status:
                </span>
                <Badge variant={OrderBadgeVariants[action.status]}>
                  {targetStatusLabel}
                </Badge>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant={isCancelAction ? "destructive" : "default"}
              disabled={isPending}
              onClick={handleConfirm}
              className="py-2 px-4"
            >
              {isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              {isPending
                ? "Processing..."
                : isCancelAction
                ? "Confirm Cancel"
                : "Confirm Update"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export const getColumns = ({
  hasPermission,
}: {
  hasPermission: HasPermission;
}) => {
  const columns: ColumnDef<Order>[] = [
    {
      header: "invoice no",
      cell: ({ row }) => row.original.invoice_no,
    },
    {
      header: "order time",
      cell: ({ row }) =>
        `${format(row.original.order_time, "PP")} ${format(
          row.original.order_time,
          "p"
        )}`,
    },
    {
      header: "customer name",
      cell: ({ row }) => (
        <span className="block max-w-52 truncate">
          {row.original.customers?.name}
        </span>
      ),
    },
    {
      header: "method",
      cell: ({ row }) => (
        <span className="capitalize">{row.original.payment_method}</span>
      ),
    },
    {
      header: "amount",
      cell: ({ row }) => formatAmount(row.original.total_amount),
    },
    {
      header: "status",
      cell: ({ row }) => {
        const status = row.original.status;

        return (
          <Badge
            variant={OrderBadgeVariants[status]}
            className="flex-shrink-0 text-xs capitalize"
          >
            {status}
          </Badge>
        );
      },
    },
    {
      header: "invoice",
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-1">
            {hasPermission("orders", "canPrint") && (
              <PrintInvoiceButton orderId={row.original.id} />
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground"
                  asChild
                >
                  <Link href={`/orders/${row.original.id}`}>
                    <ZoomIn className="size-5" />
                  </Link>
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                <p>View Invoice</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
    },
  ];

  if (hasPermission("orders", "canChangeStatus")) {
    columns.splice(0, 0, {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
    });

    columns.splice(7, 0, {
      header: "quick actions",
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-1 flex-wrap">
            {QUICK_ACTIONS.map((action) => (
              <QuickActionButton
                key={action.status}
                order={row.original}
                action={action}
                queryKey="orders"
              />
            ))}
          </div>
        );
      },
    });
  }

  return columns;
};

export const skeletonColumns: SkeletonColumn[] = [
  {
    header: <Checkbox disabled checked={false} />,
    cell: <Skeleton className="size-4 rounded-sm" />,
  },
  {
    header: "invoice no",
    cell: <Skeleton className="w-20 h-8" />,
  },
  {
    header: "order time",
    cell: <Skeleton className="w-32 h-8" />,
  },
  {
    header: "customer name",
    cell: <Skeleton className="w-32 h-8" />,
  },
  {
    header: "method",
    cell: <Skeleton className="w-14 h-8" />,
  },
  {
    header: "amount",
    cell: <Skeleton className="w-16 h-8" />,
  },
  {
    header: "status",
    cell: <Skeleton className="w-16 h-8" />,
  },
  {
    header: "quick actions",
    cell: (
      <div className="flex gap-1">
        <Skeleton className="w-8 h-8" />
        <Skeleton className="w-8 h-8" />
        <Skeleton className="w-8 h-8" />
      </div>
    ),
  },
  {
    header: "invoice",
    cell: <Skeleton className="w-20 h-8" />,
  },
];
