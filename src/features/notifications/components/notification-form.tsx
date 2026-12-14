"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { notificationFormSchema, type NotificationFormValues } from "@/schemas/notification";
import type { UpsertNotificationInput } from "@/services/notifications-service";
import type { NotificationItem } from "@/types/domain";
import { MODULE_KEYS, MODULE_LABELS } from "@/types/permissions";

const notificationToFormValues = (notification?: NotificationItem): NotificationFormValues => ({
  title: notification?.title ?? "",
  message: notification?.message ?? "",
  module: notification?.module ?? "dashboard",
  read: notification?.read ?? false,
});

const valuesToNotificationInput = (
  values: NotificationFormValues,
  notification?: NotificationItem,
): UpsertNotificationInput => ({
  title: values.title,
  message: values.message,
  module: values.module,
  read: values.read,
  createdAt: notification?.createdAt,
});

export function NotificationForm({
  notification,
  pending,
  onSubmit,
  onCancel,
}: {
  notification?: NotificationItem;
  pending?: boolean;
  onSubmit: (input: UpsertNotificationInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationFormSchema),
    defaultValues: notificationToFormValues(notification),
  });
  const { t } = useI18n();

  useUnsavedChanges(form.formState.isDirty && !form.formState.isSubmitting);

  useEffect(() => {
    form.reset(notificationToFormValues(notification));
  }, [form, notification]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(valuesToNotificationInput(values, notification));
    form.reset(values);
  });

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Title" htmlFor="title" error={form.formState.errors.title?.message}>
          <Input id="title" {...form.register("title")} />
        </FormField>
        <FormField label="Module" htmlFor="module" error={form.formState.errors.module?.message}>
          <Select id="module" {...form.register("module")}>
            {MODULE_KEYS.map((module) => (
              <option key={module} value={module}>
                {t(MODULE_LABELS[module])}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField label="Message" htmlFor="message" error={form.formState.errors.message?.message}>
        <Textarea id="message" {...form.register("message")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("read")} />
        {t("Already read")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending || form.formState.isSubmitting
            ? "Saving..."
            : notification
              ? "Save notification"
              : "Create notification"}
        </Button>
      </div>
    </form>
  );
}
