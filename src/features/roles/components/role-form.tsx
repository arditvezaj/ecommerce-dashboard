"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import { createEmptyPermissionMap } from "@/lib/permissions";
import { roleFormSchema, type RoleFormValues } from "@/schemas/role";
import type { UpsertRoleInput } from "@/services/roles-service";
import type { Role } from "@/types/domain";
import { MODULE_KEYS, MODULE_LABELS, PERMISSION_ACTIONS, type ModuleKey, type PermissionAction, type PermissionMap } from "@/types/permissions";

const roleToValues = (role?: Role): RoleFormValues => ({
  name: role?.name ?? "",
  description: role?.description ?? "",
  permissions: role?.permissions ?? createEmptyPermissionMap(),
});

export function RoleForm({
  role,
  pending,
  onSubmit,
  onCancel,
}: {
  role?: Role;
  pending?: boolean;
  onSubmit: (input: UpsertRoleInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: roleToValues(role),
  });
  const permissions = useWatch({ control: form.control, name: "permissions" }) as PermissionMap;
  const { t } = useI18n();

  useEffect(() => {
    form.reset(roleToValues(role));
  }, [form, role]);

  const togglePermission = (module: ModuleKey, action: PermissionAction) => {
    const current = permissions[module] ?? [];
    const nextActions = current.includes(action)
      ? current.filter((item) => item !== action)
      : [...current, action];
    form.setValue(
      "permissions",
      {
        ...permissions,
        [module]: nextActions,
      },
      { shouldDirty: true, shouldValidate: true },
    );
  };

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Role name" htmlFor="role-name" error={form.formState.errors.name?.message}>
          <Input id="role-name" {...form.register("name")} />
        </FormField>
        <FormField label="Description" htmlFor="role-description" error={form.formState.errors.description?.message}>
          <Textarea id="role-description" className="min-h-10" {...form.register("description")} />
        </FormField>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border/70 bg-card/70">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 text-left">{t("Module")}</th>
              {PERMISSION_ACTIONS.map((action) => (
                <th key={action} className="px-3 py-2 text-center capitalize">
                  {t(action)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODULE_KEYS.map((module) => (
              <tr key={module} className="border-t border-border">
                <td className="px-3 py-2 font-medium">{t(MODULE_LABELS[module])}</td>
                {PERMISSION_ACTIONS.map((action) => (
                  <td key={`${module}-${action}`} className="px-3 py-2 text-center">
                    <Checkbox
                      checked={permissions[module]?.includes(action) ?? false}
                      onChange={() => togglePermission(module, action)}
                      aria-label={`${t(MODULE_LABELS[module])} ${t(action)}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save role"}
        </Button>
      </div>
    </form>
  );
}
