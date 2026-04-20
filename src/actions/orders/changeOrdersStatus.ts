"use server";

import { revalidatePath } from "next/cache";

import { createServerActionClient } from "@/lib/supabase/server-action";
import { ServerActionResponse } from "@/types/server-action";
import { OrderStatus } from "@/services/orders/types";

export async function changeOrdersStatus(
  orderIds: string[],
  newOrderStatus: OrderStatus
): Promise<ServerActionResponse> {
  const supabase = createServerActionClient();

  const { error: dbError } = await supabase
    .from("orders")
    .update({ status: newOrderStatus })
    .in("id", orderIds);

  if (dbError) {
    console.error("Database update failed:", dbError);
    return { dbError: "Failed to update orders status." };
  }

  revalidatePath("/orders");
  orderIds.forEach((id) => revalidatePath(`/orders/${id}`));

  return { success: true };
}
