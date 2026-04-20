"use client";

import { useState, useTransition } from "react";
import { Loader2, Package } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

import { ExportDataButtons } from "@/components/shared/ExportDataButtons";
import { exportOrders } from "@/actions/orders/exportOrders";
import { changeOrdersStatus } from "@/actions/orders/changeOrdersStatus";
import { OrderStatus } from "@/services/orders/types";
import { RowSelectionProps } from "@/types/data-table";
import { useAuthorization } from "@/hooks/use-authorization";

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OrderActions({
  rowSelection,
  setRowSelection,
}: RowSelectionProps) {
  const { hasPermission } = useAuthorization();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<OrderStatus | "">("");

  const selectedCount = Object.keys(rowSelection).length;
  const hasSelection = selectedCount > 0;

  const getStatusLabel = (status: OrderStatus) => {
    const option = STATUS_OPTIONS.find((o) => o.value === status);
    return option ? option.label : status;
  };

  const handleBulkStatusChange = () => {
    if (!targetStatus) return;

    startTransition(async () => {
      const orderIds = Object.keys(rowSelection);
      const result = await changeOrdersStatus(orderIds, targetStatus as OrderStatus);

      if ("dbError" in result) {
        toast.error(result.dbError);
      } else {
        const statusLabel = getStatusLabel(targetStatus as OrderStatus);
        toast.success(
          selectedCount === 1
            ? `1 order updated to "${statusLabel}"`
            : `${selectedCount} orders updated to "${statusLabel}"`,
          { position: "top-center" }
        );
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        setRowSelection({});
        setIsDialogOpen(false);
        setTargetStatus("");
      }
    });
  };

  const openDialog = () => {
    if (!hasSelection) return;
    setTargetStatus("");
    setIsDialogOpen(true);
  };

  return (
    <>
      <Card className="mb-5">
        <div className="flex flex-col xl:flex-row xl:justify-between gap-4">
          <ExportDataButtons action={exportOrders} tableName="orders" />

          {hasPermission("orders", "canChangeStatus") && (
            <div className="flex flex-col sm:flex-row gap-4">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Button
                      variant="secondary"
                      size="lg"
                      type="button"
                      disabled={!hasSelection}
                      onClick={openDialog}
                      className="sm:flex-grow xl:flex-grow-0 transition-opacity duration-300 h-12"
                    >
                      <Package className="mr-2 size-4" />
                      Bulk Update Status
                      {hasSelection && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedCount}
                        </Badge>
                      )}
                    </Button>
                  </div>
                </TooltipTrigger>
                {!hasSelection && (
                  <TooltipContent>
                    <p>Select orders first to enable bulk actions</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </div>
          )}
        </div>
      </Card>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader className="mb-4">
            <AlertDialogTitle>Update Order Status</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedCount === 1
                ? "You are about to update the status of 1 selected order. Please select the new status below."
                : `You are about to update the status of ${selectedCount} selected orders. Please select the new status below.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="py-4">
            <Select
              value={targetStatus}
              onValueChange={(value) => setTargetStatus(value as OrderStatus)}
              disabled={isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="default"
              disabled={isPending || !targetStatus}
              onClick={handleBulkStatusChange}
              className="py-2 px-4"
            >
              {isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              {isPending ? "Processing..." : "Confirm Update"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
