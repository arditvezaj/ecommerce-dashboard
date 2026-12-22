import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

// The link carries a secret token: never send it on as a referrer.
export const metadata: Metadata = { referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-[calc(100vh-3rem)] w-[calc(100%-3rem)]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
