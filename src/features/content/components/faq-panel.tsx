"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PermissionGate } from "@/components/shared/permission-gate";
import { StatusBadge } from "@/components/shared/status-badge";
import { cleanTranslations, TranslationsEditor } from "@/components/shared/translations-editor";
import { useFaqMutations, useFaqs } from "@/features/content/hooks/use-content";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { faqFormSchema, type FaqFormValues } from "@/schemas/content";
import type { UpsertFaqInput } from "@/services/content-service";
import { useToastStore } from "@/stores/toast-store";
import type { FaqItem } from "@/types/domain";

const translationFields = [
  { name: "question", label: "Question" },
  { name: "answer", label: "Answer", multiline: true, rows: 5 },
  { name: "topic", label: "Topic" },
] as const;

function FaqForm({
  faq,
  nextOrder,
  pending,
  onSubmit,
  onCancel,
}: {
  faq?: FaqItem;
  nextOrder: number;
  pending: boolean;
  onSubmit: (input: UpsertFaqInput) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const form = useForm<FaqFormValues>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: {
      question: faq?.question ?? "",
      answer: faq?.answer ?? "",
      topic: faq?.topic ?? "",
      displayOrder: faq?.displayOrder ?? nextOrder,
      active: faq?.active ?? true,
      translations: faq?.translations ?? {},
    },
  });
  const translations = useWatch({ control: form.control, name: "translations" });
  const errors = form.formState.errors;
  useUnsavedChanges(form.formState.isDirty && !pending);

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({ ...values, topic: values.topic || null, translations: cleanTranslations(values.translations) }),
      )}
    >
      <FormField label="Question" htmlFor="faq-question" error={errors.question?.message}>
        <Input id="faq-question" {...form.register("question")} />
      </FormField>
      <FormField label="Answer" htmlFor="faq-answer" error={errors.answer?.message}>
        <Textarea id="faq-answer" rows={6} {...form.register("answer")} />
      </FormField>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Topic (optional)" htmlFor="faq-topic" error={errors.topic?.message}>
          <Input id="faq-topic" {...form.register("topic")} />
        </FormField>
        <FormField label="Position" htmlFor="faq-order" error={errors.displayOrder?.message}>
          <Input id="faq-order" type="number" min={0} {...form.register("displayOrder", { valueAsNumber: true })} />
        </FormField>
      </div>
      <TranslationsEditor
        idPrefix="faq"
        fields={translationFields}
        value={translations}
        disabled={pending}
        onChange={(value) => form.setValue("translations", value, { shouldDirty: true })}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        {t("Visible to customers")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save question"}
        </Button>
      </div>
    </form>
  );
}

export function FaqPanel() {
  const faqsQuery = useFaqs();
  const { save, remove } = useFaqMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [editing, setEditing] = useState<FaqItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<FaqItem | null>(null);
  const faqs = faqsQuery.data ?? [];

  const columns = useMemo<readonly DataTableColumn<FaqItem, string>[]>(
    () => [
      { id: "order", header: "Position", cell: (faq) => faq.displayOrder },
      {
        id: "question",
        header: "Question",
        cell: (faq) => (
          <div>
            <p className="font-medium">{faq.question}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">{faq.answer}</p>
          </div>
        ),
      },
      { id: "topic", header: "Topic", cell: (faq) => faq.topic ?? "–" },
      { id: "status", header: "Status", cell: (faq) => <StatusBadge value={faq.active ? "active" : "inactive"} /> },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (faq) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="content" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(faq)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="content" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => setDeleting(faq)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PermissionGate module="content" action="create">
        <div className="flex justify-end">
          <Button type="button" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" />
            New question
          </Button>
        </div>
      </PermissionGate>
      {faqsQuery.isError ? <ErrorState error={faqsQuery.error} /> : null}
      <div className="surface-panel overflow-hidden rounded-2xl">
        <DataTable items={faqs} columns={columns} getRowId={(faq) => faq.id} isLoading={faqsQuery.isLoading} />
      </div>
      <Dialog
        open={editing !== null}
        title={editing === "new" ? "New question" : "Edit question"}
        onClose={() => setEditing(null)}
      >
        {editing ? (
          <FaqForm
            faq={editing === "new" ? undefined : editing}
            nextOrder={faqs.reduce((highest, faq) => Math.max(highest, faq.displayOrder + 1), 0)}
            pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(input) =>
              save.mutate(
                { id: editing === "new" ? undefined : editing.id, input },
                {
                  onSuccess: () => {
                    pushToast({ tone: "success", title: "Question saved" });
                    setEditing(null);
                  },
                },
              )
            }
          />
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete question"
        description="Customers no longer see this question and its answer."
        confirmLabel="Delete"
        destructive
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              pushToast({ tone: "success", title: "Question deleted" });
              setDeleting(null);
            },
          })
        }
      />
    </>
  );
}
