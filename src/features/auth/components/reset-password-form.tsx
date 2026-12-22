"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorDescription } from "@/lib/errors";
import { resetPasswordSchema, type ResetPasswordValues } from "@/schemas/auth";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";

/** Public page behind the link of the "Forgot password" email. */
export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { t } = useI18n();
  const pushToast = useToastStore((state) => state.pushToast);
  const logout = useAuthStore((state) => state.logout);
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const submit = form.handleSubmit(async ({ password }) => {
    try {
      await authService.resetPassword(token, password);
      // The API ended every session, including one open in this browser.
      logout();
      pushToast({
        tone: "success",
        title: "Password changed",
        description: t("Sign in with your new password."),
      });
      router.replace("/login");
    } catch (error) {
      pushToast({
        tone: "error",
        title: "Password not changed",
        description: getErrorDescription(error),
      });
    }
  });

  return (
    <main className="app-background flex min-h-screen items-center justify-center px-5 py-10">
      <div className="surface-panel w-full max-w-md rounded-2xl p-7">
        <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <KeyRound className="h-5 w-5" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">{t("Choose a new password")}</h1>
        {token ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("You will be signed out on all devices.")}
            </p>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <FormField label="New password" htmlFor="newPassword" error={form.formState.errors.password?.message}>
                <Input id="newPassword" type="password" autoComplete="new-password" {...form.register("password")} />
              </FormField>
              <FormField
                label="Repeat the new password"
                htmlFor="confirmPassword"
                error={form.formState.errors.confirmPassword?.message}
              >
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...form.register("confirmPassword")}
                />
              </FormField>
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Saving..." : "Change password"}
              </Button>
            </form>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground" role="alert">
            {t("This link is incomplete. Open the link from the email again, or ask for a new one.")}
          </p>
        )}
        <Link href="/login" className="mt-5 inline-block text-sm font-medium text-primary hover:underline">
          {t("Back to sign in")}
        </Link>
      </div>
    </main>
  );
}
