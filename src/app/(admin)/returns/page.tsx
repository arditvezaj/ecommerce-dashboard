import { Suspense } from "react";
import { ReturnsPage } from "@/features/returns/components/returns-page";

export default function ReturnsRoutePage() {
  return (
    <Suspense>
      <ReturnsPage />
    </Suspense>
  );
}
