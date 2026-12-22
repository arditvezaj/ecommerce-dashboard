"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Download, ShieldCheck, ShieldOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton } from "@/components/shared/copy-button";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { SectionPanel } from "@/components/shared/section-panel";
import { useTwoFactorMutations, useTwoFactorStatus } from "@/features/auth/hooks/use-two-factor";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadBlob } from "@/lib/utils";
import {
  twoFactorCodeSchema,
  twoFactorDisableSchema,
  type TwoFactorCodeValues,
  type TwoFactorDisableValues,
} from "@/schemas/auth";
import type { TwoFactorSetup } from "@/services/auth-service";
import { useToastStore } from "@/stores/toast-store";

function RecoveryCodes({ codes, onClose }: { codes: readonly string[]; onClose: () => void }) {
  const { t } = useI18n();
  const text = codes.join("\n");

  return (
    <div className="space-y-5">
      <p className="text-sm">
        {t("Each code signs you in once if you lose your phone. They are shown only now, so save them somewhere safe.")}
      </p>
      <ul className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-4 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <CopyButton value={text} label="Copy codes" />
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            downloadBlob("ag-market-recovery-codes.txt", new Blob([`${text}\n`], { type: "text/plain;charset=utf-8" }))
          }
        >
          <Download className="h-4 w-4" />
          Download
        </Button>
        <Button type="button" onClick={onClose}>
          I saved the codes
        </Button>
      </div>
    </div>
  );
}

function EnableForm({
  setup,
  pending,
  onSubmit,
  onCancel,
}: {
  setup: TwoFactorSetup;
  pending: boolean;
  onSubmit: (code: string) => Promise<unknown>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const form = useForm<TwoFactorCodeValues>({
    resolver: zodResolver(twoFactorCodeSchema),
    defaultValues: { code: "" },
  });

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit(({ code }) => onSubmit(code))}>
      <p className="text-sm">{t("Scan the QR code with an authenticator app, then enter the 6-digit code it shows.")}</p>
      {/* White in dark mode too: scanners need the contrast. */}
      <div className="mx-auto w-fit rounded-xl border border-border bg-white p-4">
        <QRCodeSVG value={setup.otpauthUrl} size={184} title={t("QR code for your authenticator app")} />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm text-muted-foreground">{t("Cannot scan it? Enter this key in the app:")}</p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-lg bg-muted px-3 py-2 text-sm">{setup.secret}</code>
          <CopyButton value={setup.secret} />
        </div>
      </div>
      <FormField label="Code" htmlFor="twoFactorSetupCode" error={form.formState.errors.code?.message}>
        <Input id="twoFactorSetupCode" inputMode="numeric" autoComplete="one-time-code" {...form.register("code")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Turn on"}
        </Button>
      </div>
    </form>
  );
}

function DisableForm({
  pending,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  onSubmit: (values: TwoFactorDisableValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const form = useForm<TwoFactorDisableValues>({
    resolver: zodResolver(twoFactorDisableSchema),
    defaultValues: { password: "", code: "" },
  });

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit((values) => onSubmit(values))}>
      <FormField label="Password" htmlFor="twoFactorPassword" error={form.formState.errors.password?.message}>
        <Input
          id="twoFactorPassword"
          type="password"
          autoComplete="current-password"
          {...form.register("password")}
        />
      </FormField>
      <FormField label="Authenticator or recovery code" htmlFor="twoFactorOffCode" error={form.formState.errors.code?.message}>
        <Input id="twoFactorOffCode" autoComplete="one-time-code" {...form.register("code")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "Saving..." : "Turn off"}
        </Button>
      </div>
    </form>
  );
}

type OpenDialog =
  | { kind: "setup"; setup: TwoFactorSetup }
  | { kind: "codes"; codes: readonly string[] }
  | { kind: "disable" };

/** Two-factor sign-in of the signed-in user. */
export function TwoFactorPanel() {
  const { t } = useI18n();
  const statusQuery = useTwoFactorStatus();
  const { setup, enable, disable } = useTwoFactorMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const status = statusQuery.data;
  const close = () => setDialog(null);

  return (
    <SectionPanel
      title="Two-factor sign-in"
      description="Ask for a code from your phone after the password."
      icon={ShieldCheck}
      tone="sky"
    >
      <div className="p-4">
        {statusQuery.isError ? <ErrorState error={statusQuery.error} /> : null}
        {statusQuery.isLoading ? <Skeleton className="h-10 w-full" /> : null}
        {status ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Badge tone={status.enabled ? "success" : "neutral"}>{status.enabled ? "On" : "Off"}</Badge>
              {status.enabled ? (
                <span className="text-muted-foreground">
                  {t("Recovery codes left")}: {status.recoveryCodesLeft}
                </span>
              ) : null}
            </div>
            {status.enabled ? (
              <Button
                type="button"
                variant="outline"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => setDialog({ kind: "disable" })}
              >
                <ShieldOff className="h-4 w-4" />
                Turn off
              </Button>
            ) : (
              <Button
                type="button"
                disabled={setup.isPending}
                onClick={() => setup.mutate(undefined, { onSuccess: (data) => setDialog({ kind: "setup", setup: data }) })}
              >
                <ShieldCheck className="h-4 w-4" />
                {setup.isPending ? "Working..." : "Turn on"}
              </Button>
            )}
          </div>
        ) : null}
      </div>

      <Dialog open={dialog?.kind === "setup"} title="Turn on two-factor sign-in" onClose={close} className="max-w-md">
        {dialog?.kind === "setup" ? (
          <EnableForm
            setup={dialog.setup}
            pending={enable.isPending}
            onCancel={close}
            onSubmit={async (code) => {
              try {
                const result = await enable.mutateAsync(code);
                setDialog({ kind: "codes", codes: result.recoveryCodes });
              } catch {
                // The error toast says why; the dialog stays open for another try.
              }
            }}
          />
        ) : null}
      </Dialog>
      <Dialog open={dialog?.kind === "codes"} title="Your recovery codes" onClose={close} className="max-w-lg">
        {dialog?.kind === "codes" ? <RecoveryCodes codes={dialog.codes} onClose={close} /> : null}
      </Dialog>
      <Dialog
        open={dialog?.kind === "disable"}
        title="Turn off two-factor sign-in"
        description="Your password alone will be enough to sign in."
        onClose={close}
        className="max-w-md"
      >
        {dialog?.kind === "disable" ? (
          <DisableForm
            pending={disable.isPending}
            onCancel={close}
            onSubmit={async (values) => {
              try {
                await disable.mutateAsync(values);
                pushToast({ tone: "success", title: "Two-factor sign-in turned off" });
                close();
              } catch {
                // The error toast says why; the dialog stays open for another try.
              }
            }}
          />
        ) : null}
      </Dialog>
    </SectionPanel>
  );
}
