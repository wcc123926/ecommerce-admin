import { Metadata } from "next";

import PageTitle from "@/components/shared/PageTitle";
import Orders from "./_components";

export const metadata: Metadata = {
  title: "Orders",
};

export default async function OrdersPage() {
  return (
    <section>
      <PageTitle>Orders</PageTitle>

      <Orders />
    </section>
  );
}
