"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FilePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { MarkdownPreview } from "@/components/shared/markdown-preview";
import { PermissionGate } from "@/components/shared/permission-gate";
import { StatusBadge } from "@/components/shared/status-badge";
import { cleanTranslations, TranslationsEditor } from "@/components/shared/translations-editor";
import { useContentPageMutations, useContentPages } from "@/features/content/hooks/use-content";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { localeOptions } from "@/i18n/translations";
import { formatDateTime } from "@/lib/utils";
import { contentPageFormSchema, type ContentPageFormValues } from "@/schemas/content";
import type { UpsertPageInput } from "@/services/content-service";
import { useToastStore } from "@/stores/toast-store";
import type { ContentPage } from "@/types/domain";

/** The app links to these two, so a shop should have them. */
const LEGAL_PAGES = [
  { slug: "terms", title: "Terms and conditions", action: "Create terms page" },
  { slug: "privacy", title: "Privacy policy", action: "Create privacy page" },
] as const;

const translationFields = [
  { name: "title", label: "Title" },
  { name: "body", label: "Text (Markdown)", multiline: true, rows: 12 },
] as const;

type PageDraft = Pick<ContentPage, "slug" | "title"> & Partial<ContentPage>;

function PageForm({
  page,
  pending,
  onSubmit,
  onCancel,
}: {
  page: PageDraft;
  pending: boolean;
  onSubmit: (input: UpsertPageInput) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const form = useForm<ContentPageFormValues>({
    resolver: zodResolver(contentPageFormSchema),
    defaultValues: {
      slug: page.slug,
      title: page.title,
      body: page.body ?? "",
      published: page.published ?? false,
      translations: page.translations ?? {},
    },
  });
  const [preview, setPreview] = useState<string | null>(null);
  const translations = useWatch({ control: form.control, name: "translations" });
  const title = useWatch({ control: form.control, name: "title" });
  const body = useWatch({ control: form.control, name: "body" });
  const errors = form.formState.errors;
  useUnsavedChanges(form.formState.isDirty && !pending);
  // An empty translation falls back to the main text, as in the shop.
  const shown = preview ? translations[preview] : undefined;

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({ ...values, translations: cleanTranslations(values.translations) }),
      )}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Title" htmlFor="page-title" error={errors.title?.message}>
          <Input id="page-title" {...form.register("title")} />
        </FormField>
        <FormField label="Address (slug)" htmlFor="page-slug" error={errors.slug?.message}>
          <Input id="page-slug" {...form.register("slug")} />
        </FormField>
      </div>
      <FormField label="Text (Markdown)" htmlFor="page-body" error={errors.body?.message}>
        <Textarea id="page-body" rows={14} className="font-mono" {...form.register("body")} />
      </FormField>
      <TranslationsEditor
        idPrefix="page"
        fields={translationFields}
        value={translations}
        disabled={pending}
        onChange={(value) => form.setValue("translations", value, { shouldDirty: true })}
      />
      <div className="space-y-3 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">{t("Preview")}</p>
          <Select
            aria-label="Preview language"
            className="w-52"
            value={preview ?? ""}
            onChange={(event) => setPreview(event.target.value || null)}
          >
            <option value="">Main text</option>
            {localeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.nativeLabel}
              </option>
            ))}
          </Select>
        </div>
        <div className="max-h-80 overflow-y-auto">
          <h1 className="mb-3 text-xl font-semibold">{shown?.title?.trim() || title}</h1>
          <MarkdownPreview text={shown?.body?.trim() || body} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("published")} />
        {t("Published: customers can read this page")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save page"}
        </Button>
      </div>
    </form>
  );
}

export function PagesPanel() {
  const { t } = useI18n();
  const pagesQuery = useContentPages();
  const { save, remove } = useContentPageMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [editing, setEditing] = useState<PageDraft | null>(null);
  const [deleting, setDeleting] = useState<ContentPage | null>(null);
  const pages = pagesQuery.data;
  const missing = pages ? LEGAL_PAGES.filter((legal) => !pages.some((page) => page.slug === legal.slug)) : [];

  const columns = useMemo<readonly DataTableColumn<ContentPage, string>[]>(
    () => [
      {
        id: "title",
        header: "Page",
        cell: (page) => (
          <div>
            <p className="font-medium">{page.title}</p>
            <p className="text-xs text-muted-foreground">/{page.slug}</p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (page) => <StatusBadge value={page.published ? "published" : "draft"} />,
      },
      { id: "version", header: "Version", cell: (page) => page.version },
      { id: "updated", header: "Updated", cell: (page) => formatDateTime(page.updatedAt) },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (page) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="content" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(page)}>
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
                onClick={() => setDeleting(page)}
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
        {missing.length ? (
          <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <p className="text-sm">{t("Every shop needs terms and a privacy policy. The app links to these pages.")}</p>
            <div className="flex flex-wrap gap-2">
              {missing.map((legal) => (
                <Button
                  key={legal.slug}
                  type="button"
                  variant="outline"
                  onClick={() => setEditing({ slug: legal.slug, title: t(legal.title) })}
                >
                  <FilePlus className="h-4 w-4" />
                  {legal.action}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex justify-end">
          <Button type="button" onClick={() => setEditing({ slug: "", title: "" })}>
            <Plus className="h-4 w-4" />
            New page
          </Button>
        </div>
      </PermissionGate>
      {pagesQuery.isError ? <ErrorState error={pagesQuery.error} /> : null}
      <div className="surface-panel overflow-hidden rounded-2xl">
        <DataTable items={pages ?? []} columns={columns} getRowId={(page) => page.id} isLoading={pagesQuery.isLoading} />
      </div>
      <Dialog
        open={editing !== null}
        title={editing?.id ? "Edit page" : "New page"}
        onClose={() => setEditing(null)}
        className="max-w-4xl"
      >
        {editing ? (
          <PageForm
            page={editing}
            pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(input) =>
              save.mutate(
                { id: editing.id, input },
                {
                  onSuccess: () => {
                    pushToast({ tone: "success", title: "Page saved" });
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
        title="Delete page"
        description="Customers can no longer open this page, and links to it stop working."
        confirmLabel="Delete"
        destructive
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              pushToast({ tone: "success", title: "Page deleted" });
              setDeleting(null);
            },
          })
        }
      />
    </>
  );
}
