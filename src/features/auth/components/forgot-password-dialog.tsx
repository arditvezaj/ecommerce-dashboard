"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorDescription } from "@/lib/errors";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/schemas/auth";
import { authService } from "@/services/auth-service";
import { useToastStore } from "@/stores/toast-store";

export function ForgotPasswordDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const { t } = useI18n();
  const pushToast = useToastStore((state) => state.pushToast);
  const [sent, setSent] = useState(false);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email },
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await authService.forgotPassword(values.email);
      setSent(true);
    } catch (error) {
      pushToast({ tone: "error", title: "Email not sent", description: getErrorDescription(error) });
    }
  });

  return (
    <Dialog
      open
      title="Forgot password"
      description="We email you a link to choose a new password."
      onClose={onClose}
      className="max-w-md"
    >
      {sent ? (
        <div className="space-y-5">
          <p className="text-sm" role="status">
            {t("If this email belongs to an account, a link is on its way. Check your spam folder too.")}
          </p>
          <div className="flex justify-end">
            <Button type="button" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={submit}>
          <FormField label="Email" htmlFor="forgotEmail" error={form.formState.errors.email?.message}>
            <Input id="forgotEmail" type="email" autoComplete="email" {...form.register("email")} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Sending..." : "Send link"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
