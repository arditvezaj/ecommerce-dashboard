"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, LockKeyhole, Package, ShieldCheck, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { ForgotPasswordDialog } from "@/features/auth/components/forgot-password-dialog";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import { authService } from "@/services/auth-service";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import { getErrorDescription, getErrorKey } from "@/lib/errors";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";

const demoAccounts = [
  { label: "Administrator", email: "admin@ag-market.com", role: "Full platform access" },
  { label: "Manager", email: "manager@ag-market.com", role: "Catalog, orders, and settings" },
  { label: "Worker", email: "worker@ag-market.com", role: "Inventory and fulfilment" },
  { label: "Intern", email: "intern@ag-market.com", role: "Orders, products, and stock (read-only)" },
];

function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative h-9 w-9 overflow-hidden rounded-lg border border-border bg-card">
        <Image src="/brand/app-icon.png" alt="AG Market" fill sizes="36px" className="object-cover" priority />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold">AG Market</p>
        <p className="text-xs text-muted-foreground">{t("Commerce operations")}</p>
      </div>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const setSession = useAuthStore((state) => state.setSession);
  const pushToast = useToastStore((state) => state.pushToast);
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "admin@ag-market.com",
      password: "password123",
    },
  });

  const [twoFactorCode, setTwoFactorCode] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const askingForCode = twoFactorCode !== null;
  const selectedEmail = useWatch({ control: form.control, name: "email" });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const code = twoFactorCode?.trim();
      const result = await authService.login(code ? { ...values, twoFactorCode: code } : values);
      setSession(result.user, result.tokens);
      pushToast({
        tone: "success",
        title: "Signed in",
        description: `${t("Welcome back,")} ${result.user.name}.`,
      });
      router.replace(searchParams.get("next") || "/dashboard");
    } catch (error) {
      const errorKey = getErrorKey(error);
      // First answer for an account with two-factor on: ask for the code, it is not a failure.
      if (errorKey === "auth.twoFactorRequired" && !askingForCode) {
        setTwoFactorCode("");
        return;
      }
      if (errorKey === "auth.twoFactorInvalid") {
        setTwoFactorCode("");
      }
      pushToast({
        tone: "error",
        title: "Sign in failed",
        description: getErrorDescription(error),
      });
    }
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(500px,640px)]">
        <section className="relative hidden overflow-hidden text-white lg:block">
          <Image
            src="/brand/login-operations-photo.png"
            alt={t("Ecommerce fulfilment workspace with inventory, parcels, and analytics dashboards")}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover motion-safe:animate-[login-zoom_24s_ease-out_forwards]"
            priority
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#06281a] via-[#0b3a26]/70 to-[#0b3a26]/30" aria-hidden />
          <div className="absolute inset-0 bg-linear-to-r from-black/30 to-transparent" aria-hidden />
          <div className="hero-pattern pointer-events-none absolute inset-0 opacity-30 mask-[linear-gradient(200deg,black,transparent_55%)]" aria-hidden />

          <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
            <div className="w-fit rounded-2xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-md [&_p]:text-white [&_p+p]:text-white/70">
              <Brand />
            </div>

            <div className="max-w-xl">
              <div className="mb-6 flex flex-wrap gap-2">
                {[
                  { icon: Package, label: "Inventory" },
                  { icon: ShoppingBag, label: "Orders" },
                  { icon: ShieldCheck, label: "Roles" },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t(label)}
                  </span>
                ))}
              </div>
              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight drop-shadow-sm xl:text-5xl">
                {t("A calmer control room for commerce teams")}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/80">
                {t("Manage catalog data, inventory movement, orders, users, roles, permissions, and platform settings from a single permission-aware workspace.")}
              </p>
              <p className="mt-10 border-t border-white/15 pt-5 text-xs text-white/60">
                {t("REST mode uses the seeded backend and bearer tokens from the NestJS API.")}
              </p>
            </div>
          </div>
        </section>

        <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 sm:px-8">
          <div className="app-background absolute inset-0" aria-hidden />
          <div className="absolute inset-0 bg-[url('/brand/login-operations-photo.png')] bg-cover bg-center opacity-[0.06] blur-sm lg:hidden" aria-hidden />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary/15 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-emerald-300/20 blur-3xl dark:bg-emerald-500/10" aria-hidden />
          <div className="hero-pattern pointer-events-none absolute inset-0 opacity-60 invert mask-[radial-gradient(ellipse_at_center,black,transparent_70%)] dark:invert-0 dark:opacity-30" aria-hidden />

          <div className="relative w-full max-w-lg rounded-3xl border border-border/70 bg-card/80 p-7 shadow-xl shadow-primary/5 backdrop-blur-xl sm:p-9">
            <div className="mb-8 lg:hidden">
              <Brand />
            </div>

            <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <LockKeyhole className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-semibold tracking-tight">
              {t(askingForCode ? "Two-factor sign-in" : "Welcome back")}
            </h2>
            {askingForCode ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {t("Enter the code from your authenticator app, or one of your recovery codes.")}
              </p>
            ) : null}
            <div className={askingForCode ? "hidden" : undefined}>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("Use a demo account with password")}{" "}
                <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-foreground">password123</span>.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2" role="radiogroup" aria-label={t("Workspace")}>
                {demoAccounts.map((account) => {
                  const selected = selectedEmail === account.email;
                  return (
                    <button
                      key={account.email}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => form.setValue("email", account.email, { shouldDirty: true, shouldValidate: true })}
                      className={cn(
                        "flex w-full min-w-0 items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all",
                        selected
                          ? "border-primary/50 bg-accent shadow-sm ring-1 ring-primary/20"
                          : "border-border bg-background/60 hover:-translate-y-px hover:border-primary/30 hover:bg-muted/60",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{t(account.label)}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {account.email} · {t(account.role)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                        )}
                      >
                        {selected ? <Check className="h-3 w-3" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
              {askingForCode ? (
                <FormField label="Authenticator or recovery code" htmlFor="twoFactorCode">
                  <Input
                    id="twoFactorCode"
                    autoComplete="one-time-code"
                    autoFocus
                    required
                    maxLength={20}
                    className="h-11"
                    value={twoFactorCode}
                    onChange={(event) => setTwoFactorCode(event.target.value)}
                  />
                </FormField>
              ) : (
                <>
                  <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
                    <Input id="email" type="email" autoComplete="email" className="h-11" {...form.register("email")} />
                  </FormField>
                  <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
                    <Input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      className="h-11"
                      {...form.register("password")}
                    />
                  </FormField>
                </>
              )}
              <Button
                type="submit"
                className="group h-11 w-full shadow-lg shadow-primary/20"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? t("Signing in...") : t("Sign in")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  className="cursor-pointer text-sm font-medium text-primary hover:underline"
                  onClick={() => (askingForCode ? setTwoFactorCode(null) : setForgotOpen(true))}
                >
                  {t(askingForCode ? "Back to sign in" : "Forgot password?")}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
      {forgotOpen ? <ForgotPasswordDialog email={selectedEmail} onClose={() => setForgotOpen(false)} /> : null}
    </div>
  );
}
