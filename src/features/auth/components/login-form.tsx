"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import { authService } from "@/services/auth-service";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import { getErrorMessage, getErrorRequestId } from "@/lib/errors";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";

const demoAccounts = [
  { label: "Administrator", email: "admin@example.test", role: "Full platform access" },
  { label: "Manager", email: "manager@example.test", role: "Catalog, orders, and settings" },
  { label: "Worker", email: "worker@example.test", role: "Inventory and fulfilment" },
];

function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative h-9 w-9 overflow-hidden rounded-lg border border-border bg-card">
        <Image src="/brand/app-icon.png" alt={t("Ecommerce Admin")} fill sizes="36px" className="object-cover" priority />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold">Ecommerce Admin</p>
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
      email: "admin@example.test",
      password: "password123",
    },
  });

  const selectedEmail = useWatch({ control: form.control, name: "email" });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await authService.login(values);
      setSession(result.user, result.tokens);
      pushToast({
        tone: "success",
        title: "Signed in",
        description: `${t("Welcome back,")} ${result.user.name}.`,
      });
      router.replace(searchParams.get("next") || "/dashboard");
    } catch (error) {
      const requestId = getErrorRequestId(error);
      pushToast({
        tone: "error",
        title: "Sign in failed",
        description: requestId
          ? `${getErrorMessage(error)} Request ID: ${requestId}`
          : getErrorMessage(error),
      });
    }
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(440px,520px)]">
        <section className="hero-gradient relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14">
          <div className="hero-pattern pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(160deg,black,transparent_70%)]" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
          <div className="relative [&_p]:text-white [&_p+p]:text-white/70">
            <Brand />
          </div>
          <div className="relative max-w-xl">
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight xl:text-5xl">
              {t("A calmer control room for commerce teams")}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/75">
              {t("Manage catalog data, inventory movement, orders, users, roles, permissions, and platform settings from a single permission-aware workspace.")}
            </p>
            <div className="relative mt-10 aspect-[16/9] max-w-xl overflow-hidden rounded-2xl ring-1 ring-white/20 shadow-2xl shadow-black/20">
              <Image
                src="/brand/login-operations-photo.png"
                alt={t("Ecommerce fulfilment workspace with inventory, parcels, and analytics dashboards")}
                fill
                sizes="(min-width: 1280px) 576px, 50vw"
                className="object-cover"
                priority
              />
            </div>
          </div>
          <p className="relative text-xs text-white/60">
            {t("REST mode uses the seeded backend and bearer tokens from the NestJS API.")}
          </p>
        </section>

        <main className="app-background flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-sm">
            <div className="mb-10 lg:hidden">
              <Brand />
            </div>

            <h2 className="text-2xl font-semibold tracking-tight">{t("Sign in")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("Use a demo account with password")}{" "}
              <span className="font-mono font-medium text-foreground">password123</span>.
            </p>

            <div className="mt-6 grid gap-2" role="radiogroup" aria-label={t("Workspace")}>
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
                      "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                      selected
                        ? "border-primary/40 bg-accent"
                        : "border-border bg-card hover:bg-muted/60",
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

            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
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
              <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
