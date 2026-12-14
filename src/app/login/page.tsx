import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-[calc(100vh-3rem)] w-[calc(100%-3rem)]" />}>
      <LoginForm />
    </Suspense>
  );
}
