"use client";

import { useState, Fragment } from "react";

import OrderActions from "./OrderActions";
import OrderFilters from "./OrderFilters";
import AllOrders from "./orders-table";

export default function Orders() {
  const [rowSelection, setRowSelection] = useState({});

  return (
    <Fragment>
      <OrderActions
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
      <OrderFilters />
      <AllOrders
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
    </Fragment>
  );
}
