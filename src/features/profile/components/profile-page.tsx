"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Mail, Settings2, UserRound } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { ImageUploader } from "@/components/shared/image-uploader";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { SectionPanel } from "@/components/shared/section-panel";
import { TwoFactorPanel } from "@/features/profile/components/two-factor-panel";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { useSettingsMutations, useSettingsOverview } from "@/features/settings/hooks/use-settings-overview";
import { useWarehouses } from "@/features/inventory/hooks/use-inventory";
import { useUserMutations } from "@/features/users/hooks/use-users";
import { useI18n } from "@/i18n/i18n-provider";
import { profileFormSchema, type ProfileFormValues } from "@/schemas/profile";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";

const initials = (name?: string) =>
  name
    ?.split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "U";

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const userMutations = useUserMutations();
  const settingsQuery = useSettingsOverview();
  const warehousesQuery = useWarehouses();
  const settingsMutations = useSettingsMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      avatarUrl: user?.avatarUrl ?? "",
    },
  });
  const avatarUrl = useWatch({ control: form.control, name: "avatarUrl" });

  useEffect(() => {
    form.reset({
      name: user?.name ?? "",
      email: user?.email ?? "",
      avatarUrl: user?.avatarUrl ?? "",
    });
  }, [form, user]);

  const submitProfile = form.handleSubmit(async (values) => {
    if (!user) {
      return;
    }

    await userMutations.updateProfile.mutateAsync({
      userId: user.id,
      input: values,
    });
    pushToast({ tone: "success", title: "Profile saved" });
  });

  return (
    <RouteGuard module="profile" action="view">
      <PageHeader
        title="Profile"
        description="Manage your account identity and, for managers and administrators, the public store profile."
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <SectionPanel title="Your account" description="Signed-in account details and role context." icon={UserRound} tone="teal">
          <div className="grid gap-5 p-4 lg:grid-cols-[280px_1fr]">
            <div className="rounded-lg border border-border/70 bg-muted/35 p-4">
              <div className="flex flex-col items-center text-center">
                {user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-24 w-24 rounded-xl border border-border bg-card object-cover"
                  />
                ) : (
                  <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-primary-foreground">
                    {initials(user?.name)}
                  </span>
                )}
                <p className="mt-3 font-semibold">{user?.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{user?.roleName ? t(user.roleName) : null}</p>
                <span className="mt-3 inline-flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" />
                  {user?.email}
                </span>
              </div>
            </div>
            <PermissionGate
              module="profile"
              action="update"
              fallback={<p className="text-sm text-muted-foreground">{t("Profile editing is available to managers and administrators.")}</p>}
            >
              <form className="space-y-5" onSubmit={submitProfile}>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField label="Name" htmlFor="profileName" error={form.formState.errors.name?.message}>
                    <Input id="profileName" {...form.register("name")} />
                  </FormField>
                  <FormField label="Email" htmlFor="profileEmail" error={form.formState.errors.email?.message}>
                    <Input id="profileEmail" type="email" {...form.register("email")} />
                  </FormField>
                </div>
                <FormField label="Profile photo" htmlFor="avatarUrl" error={form.formState.errors.avatarUrl?.message}>
                  <ImageUploader
                    label="Profile photo"
                    value={avatarUrl ? [avatarUrl] : []}
                    onChange={(images) =>
                      form.setValue("avatarUrl", images[0] ?? "", {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                </FormField>
                <div className="flex justify-end border-t border-border pt-4">
                  <Button
                    type="submit"
                    disabled={userMutations.updateProfile.isPending || form.formState.isSubmitting}
                  >
                    <Camera className="h-4 w-4" />
                    {userMutations.updateProfile.isPending || form.formState.isSubmitting ? "Saving..." : "Save profile"}
                  </Button>
                </div>
              </form>
            </PermissionGate>
          </div>
        </SectionPanel>
        <TwoFactorPanel />
        <SectionPanel
          title="Store profile"
          description="Public store identity shown across checkout, support, and operational communications."
          icon={Settings2}
          tone="indigo"
        >
          <div className="p-4">
            <PermissionGate
              module="settings"
              action="update"
              fallback={<p className="text-sm text-muted-foreground">{t("Store profile editing is available to managers and administrators.")}</p>}
            >
              {settingsQuery.data ? (
                <SettingsForm
                  settings={settingsQuery.data.settings}
                  warehouses={warehousesQuery.data ?? []}
                  pending={settingsMutations.updateSettings.isPending}
                  onSubmit={async (values) => {
                    await settingsMutations.updateSettings.mutateAsync(values);
                    pushToast({ tone: "success", title: "Store profile saved" });
                  }}
                />
              ) : null}
            </PermissionGate>
          </div>
        </SectionPanel>
      </div>
    </RouteGuard>
  );
}
