"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search, Package, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import OrderActions from "./OrderActions";
import OrderFilters from "./OrderFilters";
import AllOrders from "./orders-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Typography from "@/components/ui/typography";
import { Badge } from "@/components/ui/badge";

export default function Orders() {
  const searchParams = useSearchParams();
  const [rowSelection, setRowSelection] = useState({});
  const [previousFilters, setPreviousFilters] = useState("");

  const getCurrentFilterKey = useCallback(() => {
    const params = new URLSearchParams(searchParams);
    const keysToInclude = ["status", "method", "search", "start-date", "end-date"];
    const filteredParams = new URLSearchParams();
    keysToInclude.forEach((key) => {
      const value = params.get(key);
      if (value) filteredParams.set(key, value);
    });
    return filteredParams.toString();
  }, [searchParams]);

  useEffect(() => {
    const currentFilters = getCurrentFilterKey();
    const hasExistingSelection = Object.keys(rowSelection).length > 0;

    if (previousFilters && currentFilters !== previousFilters && hasExistingSelection) {
      setRowSelection({});
      toast.info("Filter changed. Selection has been cleared.", {
        position: "top-center",
        duration: 2000,
      });
    }

    setPreviousFilters(currentFilters);
  }, [searchParams, getCurrentFilterKey, previousFilters]);

  const hasActiveFilters = () => {
    const params = new URLSearchParams(searchParams);
    return (
      params.has("status") ||
      params.has("method") ||
      params.has("search") ||
      params.has("start-date") ||
      params.has("end-date")
    );
  };

  const selectedCount = Object.keys(rowSelection).length;

  return (
    <div className="space-y-5">
      {selectedCount > 0 && (
        <Card className="p-4 border-primary/20 bg-primary/5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-sm px-3 py-1">
                {selectedCount} order{selectedCount > 1 ? "s" : ""} selected
              </Badge>
              <Typography className="text-sm text-muted-foreground">
                Use "Bulk Update Status" to modify selected orders
              </Typography>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
              className="text-sm"
            >
              Clear selection
            </Button>
          </div>
        </Card>
      )}

      <OrderActions
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
      <OrderFilters />
      <AllOrders
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
    </div>
  );
}
