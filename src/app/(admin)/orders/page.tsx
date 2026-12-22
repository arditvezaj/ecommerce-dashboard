import { Suspense } from "react";
import { OrdersPage } from "@/features/orders/components/orders-page";

export default function OrdersRoutePage() {
  return (
    <Suspense>
      <OrdersPage />
    </Suspense>
  );
}
