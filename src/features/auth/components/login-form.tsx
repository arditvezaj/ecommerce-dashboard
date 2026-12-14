"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CheckCircle2,
  ClipboardList,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
  UserRound,
  Warehouse,
} from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import { authService } from "@/services/auth-service";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorMessage, getErrorRequestId } from "@/lib/errors";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";

const demoAccounts = [
  {
    label: "Administrator",
    email: "admin@example.test",
    role: "Full platform access",
    accent: "bg-emerald-500",
  },
  {
    label: "Manager",
    email: "manager@example.test",
    role: "Catalog, orders, and settings",
    accent: "bg-indigo-500",
  },
  {
    label: "Worker",
    email: "worker@example.test",
    role: "Inventory and fulfilment",
    accent: "bg-amber-500",
  },
];

const operations = [
  { label: "Orders", value: "128", icon: ClipboardList, color: "text-indigo-600 dark:text-indigo-300" },
  { label: "Stock alerts", value: "3", icon: Bell, color: "text-amber-600 dark:text-amber-300" },
  { label: "Warehouses", value: "2", icon: Warehouse, color: "text-sky-600 dark:text-sky-300" },
];

const fulfilmentQueue = [
  { order: "ORD-1024", status: "Partial", icon: PackageCheck, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200" },
  { order: "ORD-1023", status: "Delivered", icon: Truck, tone: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-200" },
  { order: "ORD-1022", status: "Review", icon: ShieldCheck, tone: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200" },
];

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
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(420px,500px)]">
        <section className="relative hidden overflow-hidden border-r border-border/75 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--background)_88%,white)_0%,color-mix(in_srgb,var(--muted)_86%,white)_48%,color-mix(in_srgb,var(--accent)_62%,white)_100%)] px-8 py-8 dark:bg-[linear-gradient(135deg,#0d131b_0%,#111d25_48%,#182138_100%)] lg:flex lg:flex-col xl:px-12">
          <div className="pointer-events-none absolute inset-y-10 right-[-8rem] w-[34rem] opacity-[0.08] dark:opacity-[0.12]">
            <Image
              src="/brand/logo.png"
              alt=""
              fill
              sizes="544px"
              className="object-contain"
              priority
            />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="relative h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-card shadow-[0_16px_28px_color-mix(in_srgb,var(--primary)_22%,transparent)]">
                <Image
                  src="/brand/app-icon.png"
                  alt={t("Ecommerce Admin")}
                  fill
                  sizes="44px"
                  className="object-cover"
                  priority
                />
              </span>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide">Ecommerce Admin</p>
                <p className="text-xs font-medium text-muted-foreground">{t("Commerce operations")}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/45 dark:text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t("REST API connected")}
            </span>
          </div>

          <div className="relative z-10 flex flex-1 items-center py-10">
            <div className="grid w-full items-center gap-10 xl:grid-cols-[minmax(0,0.95fr)_minmax(360px,440px)]">
              <div className="max-w-2xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-border/80 bg-card/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {t("Live operations")}
                </div>
                <h1 className="max-w-xl text-5xl font-semibold leading-[1.02] tracking-normal text-foreground xl:text-6xl">
                  {t("A calmer control room for commerce teams")}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
                  {t("Manage catalog data, inventory movement, orders, users, roles, permissions, and platform settings from a single permission-aware workspace.")}
                </p>

                <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
                  {operations.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-lg border border-border/80 bg-card/82 p-4 shadow-sm backdrop-blur">
                        <div className="flex items-center justify-between gap-2">
                          <Icon className={`h-4 w-4 ${item.color}`} />
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        </div>
                        <p className="mt-5 text-3xl font-semibold">{item.value}</p>
                        <p className="mt-1 truncate text-xs font-medium text-muted-foreground">{t(item.label)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="relative hidden aspect-[4/5] max-h-[620px] overflow-hidden rounded-lg border border-border/80 bg-card shadow-[0_28px_80px_color-mix(in_srgb,#0f172a_20%,transparent)] xl:block">
                <Image
                  src="/brand/login-operations-photo.png"
                  alt={t("Ecommerce fulfilment workspace with inventory, parcels, and analytics dashboards")}
                  fill
                  sizes="440px"
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-white/10" />
                <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/88 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    {t("Fulfilment desk")}
                  </span>
                  <span className="rounded-md bg-slate-950/72 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur">
                    76%
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-white/20 bg-slate-950/70 p-3 text-white shadow-xl backdrop-blur-md">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{t("Pending load")}</p>
                      <p className="mt-0.5 text-xs text-white/70">{t("Orders still waiting")}</p>
                    </div>
                    <span className="rounded-md bg-emerald-400/20 px-2 py-1 text-xs font-bold text-emerald-100">
                      {t("Synced just now")}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {fulfilmentQueue.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.order} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md bg-white/10 p-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/14 text-white">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold">{item.order}</p>
                            <p className="truncate text-[11px] text-white/65">{t("Customer-visible and internal order state changes.")}</p>
                          </div>
                          <span className="rounded-md border border-white/15 px-2 py-1 text-[11px] font-semibold text-white/85">
                            {t(item.status)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-border/70 pt-5 text-xs font-medium text-muted-foreground">
            <span>{t("Audit log sync is healthy")}</span>
            <span>{t("Synced just now")}</span>
          </div>
        </section>

        <main className="flex min-h-screen items-center justify-center px-4 py-7 sm:px-6 lg:px-8">
          <div className="w-full max-w-md">
            <div className="mb-7 flex items-center justify-between lg:hidden">
              <div className="flex items-center gap-3">
                <span className="relative h-11 w-11 overflow-hidden rounded-lg border border-white/15 bg-card shadow-sm">
                  <Image
                    src="/brand/app-icon.png"
                    alt={t("Ecommerce Admin")}
                    fill
                    sizes="44px"
                    className="object-cover"
                    priority
                  />
                </span>
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide">Ecommerce Admin</p>
                  <p className="text-xs text-muted-foreground">{t("Commerce operations")}</p>
                </div>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                <LockKeyhole className="h-4 w-4" />
              </span>
            </div>

            <div className="relative mb-5 aspect-[16/7] overflow-hidden rounded-lg border border-border bg-card shadow-sm lg:hidden">
              <Image
                src="/brand/login-operations-photo.png"
                alt={t("Ecommerce fulfilment workspace with inventory, parcels, and analytics dashboards")}
                fill
                sizes="(max-width: 1024px) 100vw"
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-md bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                {t("Fulfilment desk")}
              </span>
            </div>

            <div className="surface-panel rounded-lg bg-surface/95 p-5 sm:p-6">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 inline-flex items-center gap-2 rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {t("Workspace")}
                  </p>
                  <h2 className="text-3xl font-semibold tracking-normal">{t("Sign in")}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {t("Use a demo account with password")} <span className="font-mono font-semibold text-foreground">password123</span>.
                  </p>
                </div>
                <span className="relative hidden h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-card sm:block">
                  <Image
                    src="/brand/logo.png"
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </span>
              </div>

              <div className="mb-5 grid gap-2">
                {demoAccounts.map((account) => {
                  const selected = selectedEmail === account.email;
                  return (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => form.setValue("email", account.email, { shouldDirty: true, shouldValidate: true })}
                      className={`grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                        selected
                          ? "border-ring bg-primary/10 shadow-[0_10px_28px_color-mix(in_srgb,var(--primary)_14%,transparent)]"
                          : "border-border bg-card/75 hover:border-ring/50 hover:bg-muted/50"
                      }`}
                      aria-pressed={selected}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${account.accent}`} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{t(account.label)}</span>
                        <span className="block truncate text-xs text-muted-foreground">{account.email} / {t(account.role)}</span>
                      </span>
                      <span className={`flex h-8 w-8 items-center justify-center rounded-md ${
                        selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}>
                        <UserRound className="h-4 w-4" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <form className="space-y-4" onSubmit={onSubmit}>
                <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    className="h-11"
                    {...form.register("email")}
                  />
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

            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              {t("REST mode uses the seeded backend and bearer tokens from the NestJS API.")}
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
