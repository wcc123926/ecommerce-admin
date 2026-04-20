"use client";

import { useSearchParams } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, AlertCircle, RefreshCw, Package } from "lucide-react";

import OrdersTable from "./Table";
import { getColumns, skeletonColumns } from "./columns";
import TableSkeleton from "@/components/shared/table/TableSkeleton";

import { getSearchParams } from "@/helpers/getSearchParams";
import { fetchOrders } from "@/services/orders";
import { createBrowserClient } from "@/lib/supabase/client";
import { RowSelectionProps } from "@/types/data-table";
import { useAuthorization } from "@/hooks/use-authorization";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Typography from "@/components/ui/typography";
import { Badge } from "@/components/ui/badge";

function TableEmpty({ onReset }: { onReset?: () => void }) {
  return (
    <Card className="border-2 border-dashed border-muted-foreground/20">
      <div className="px-4 py-16 min-h-60 text-center grid place-items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-full bg-muted">
            <Search className="size-8 text-muted-foreground" />
          </div>

          <div className="space-y-2">
            <Typography variant="h4" className="text-muted-foreground">
              No orders found
            </Typography>
            <Typography
              component="p"
              className="text-sm text-muted-foreground max-w-md"
            >
              No orders match your current filter criteria. Try adjusting
              your search terms or filters.
            </Typography>
          </div>

          <div className="flex flex-wrap gap-2 justify-center mt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onReset}
              className="text-sm"
            >
              <RefreshCw className="mr-2 size-4" />
              Reset Filters
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function TableError({
  errorMessage,
  onRetry,
}: {
  errorMessage?: string;
  onRetry: () => void;
}) {
  return (
    <Card className="border-destructive/50 border-2 overflow-hidden bg-destructive/5">
      <div className="px-4 py-16 min-h-60 text-center grid place-items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-full bg-destructive/10">
            <AlertCircle className="size-8 text-destructive" />
          </div>

          <div className="space-y-2">
            <Typography variant="h4" className="text-destructive">
              Something went wrong
            </Typography>
            <Typography
              component="p"
              className="text-sm text-muted-foreground max-w-md"
            >
              {errorMessage ||
                "There was an error loading the orders. Please try again."}
            </Typography>
          </div>

          <Button
            onClick={onRetry}
            variant="destructive"
            className="py-3 px-8 mt-2"
          >
            <RefreshCw className="size-4 mr-2" />
            Retry Loading
          </Button>
        </div>
      </div>
    </Card>
  );
}

function TableLoading({ perPage }: { perPage: number }) {
  return (
    <div className="opacity-80">
      <TableSkeleton perPage={perPage} columns={skeletonColumns} />
    </div>
  );
}

export default function AllOrders({
  rowSelection,
  setRowSelection,
}: RowSelectionProps) {
  const { hasPermission } = useAuthorization();
  const columns = getColumns({ hasPermission });
  const searchParams = useSearchParams();
  const { page, limit, search, status, method, startDate, endDate } =
    getSearchParams(searchParams);

  const hasActiveFilters =
    search || status || method || startDate || endDate;

  const handleResetFilters = () => {
    window.location.href = "/orders";
  };

  const {
    data: orders,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      "orders",
      page,
      limit,
      search,
      status,
      method,
      startDate,
      endDate,
    ],
    queryFn: () =>
      fetchOrders(createBrowserClient(), {
        page,
        limit,
        search,
        status,
        method,
        startDate,
        endDate,
      }),
    placeholderData: keepPreviousData,
  });

  if (isLoading && !orders) {
    return <TableLoading perPage={limit} />;
  }

  if (isError || !orders) {
    return (
      <TableError
        errorMessage="Something went wrong while trying to fetch orders."
        onRetry={() => refetch()}
      />
    );
  }

  if (orders.data.length === 0 && !isFetching) {
    return <TableEmpty onReset={hasActiveFilters ? handleResetFilters : undefined} />;
  }

  return (
    <div className="relative">
      {isFetching && orders && (
        <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-md border">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Package className="size-5 animate-pulse" />
            <span className="text-sm">Refreshing orders...</span>
          </div>
        </div>
      )}

      <OrdersTable
        columns={columns}
        data={orders.data}
        pagination={orders.pagination}
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
    </div>
  );
}
