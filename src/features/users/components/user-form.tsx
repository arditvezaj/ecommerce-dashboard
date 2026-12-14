"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormField } from "@/components/shared/form-field";
import { userFormSchema, type UserFormValues } from "@/schemas/user";
import type { UpsertUserInput } from "@/services/users-service";
import type { Role, User } from "@/types/domain";

export function UserForm({
  user,
  roles,
  pending,
  onSubmit,
  onCancel,
}: {
  user?: User;
  roles: readonly Role[];
  pending?: boolean;
  onSubmit: (input: UpsertUserInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      roleId: user?.roleId ?? roles[0]?.id ?? "",
      accountStatus: user?.accountStatus ?? "active",
    },
  });

  useEffect(() => {
    form.reset({
      name: user?.name ?? "",
      email: user?.email ?? "",
      roleId: user?.roleId ?? roles[0]?.id ?? "",
      accountStatus: user?.accountStatus ?? "active",
    });
  }, [form, roles, user]);

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormField label="Name" htmlFor="user-name" error={form.formState.errors.name?.message}>
        <Input id="user-name" {...form.register("name")} />
      </FormField>
      <FormField label="Email" htmlFor="user-email" error={form.formState.errors.email?.message}>
        <Input id="user-email" type="email" {...form.register("email")} />
      </FormField>
      <FormField label="Role" htmlFor="roleId" error={form.formState.errors.roleId?.message}>
        <Select id="roleId" {...form.register("roleId")}>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Account status" htmlFor="accountStatus" error={form.formState.errors.accountStatus?.message}>
        <Select id="accountStatus" {...form.register("accountStatus")}>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
        </Select>
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save user"}
        </Button>
      </div>
    </form>
  );
}
