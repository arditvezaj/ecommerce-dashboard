"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { useI18n } from "@/i18n/i18n-provider";
import type { PlatformListRequest } from "@/services/settings-service";
import { useToastStore } from "@/stores/toast-store";
import type { PaginatedResponse } from "@/types/api";
import type { ModuleKey } from "@/types/permissions";

const activeStates = ["all", "active", "inactive"] as const;

type PlatformListLabels = {
  title: string;
  description: string;
  searchPlaceholder: string;
  create: string;
  createTitle: string;
  editTitle: string;
  dialogDescription: string;
  created: string;
  updated: string;
};

type RecordFormProps<TItem, TInput> = {
  item?: TItem;
  onSubmit: (input: TInput) => Promise<void>;
  onCancel: () => void;
};

/** Full list page for the small record types managed from settings. */
export function PlatformListPage<TItem extends { id: string; name: string }, TInput, TSort extends string>({
  module,
  labels,
  columns,
  request,
  onRequestChange,
  query,
  onCreate,
  onUpdate,
  onDelete,
  deleting,
  renderForm,
  back = { href: "/settings", label: "Back to settings", module: "settings" },
  actions,
  deleteDescription = "Delete {name} from the settings store.",
}: {
  module: ModuleKey;
  labels: PlatformListLabels;
  columns: readonly DataTableColumn<TItem, TSort>[];
  request: PlatformListRequest<TSort>;
  onRequestChange: (request: PlatformListRequest<TSort>) => void;
  query: { data?: PaginatedResponse<TItem>; isLoading: boolean; isError: boolean; error: unknown };
  onCreate: (input: TInput) => Promise<unknown>;
  onUpdate: (id: string, input: TInput) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  deleting: boolean;
  renderForm: (props: RecordFormProps<TItem, TInput>) => React.ReactNode;
  /** The page this list is opened from. */
  back?: { href: string; label: string; module: ModuleKey };
  /** More buttons next to "create". */
  actions?: React.ReactNode;
  /** `{name}` is replaced by the record's name. */
  deleteDescription?: string;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TItem | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<TItem | null>(null);
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const openForm = (item?: TItem) => {
    setEditing(item);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(undefined);
  };

  const submit = async (input: TInput) => {
    if (editing) {
      await onUpdate(editing.id, input);
    } else {
      await onCreate(input);
    }
    pushToast({ tone: "success", title: editing ? labels.updated : labels.created });
    closeForm();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await onDelete(deleteTarget.id);
    } catch {
      // The mutation cache already reports the failure; keep the dialog open to retry.
      return;
    }
    pushToast({ tone: "success", title: "Record deleted" });
    setDeleteTarget(null);
  };

  const allColumns: DataTableColumn<TItem, TSort>[] = [
    ...columns,
    {
      id: "actions",
      header: "Actions",
      className: "text-right",
      cell: (item) => (
        <div className="flex justify-end gap-2">
          <PermissionGate module={module} action="update">
            <Button type="button" variant="outline" size="sm" onClick={() => openForm(item)}>
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          </PermissionGate>
          <PermissionGate module={module} action="delete">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
              onClick={() => setDeleteTarget(item)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  return (
    <RouteGuard module={module} action="view">
      <PageHeader
        title={labels.title}
        description={labels.description}
        actions={
          <>
            <PermissionGate module={back.module} action="view">
              <LinkButton href={back.href}>
                <ArrowLeft className="h-4 w-4" />
                {t(back.label)}
              </LinkButton>
            </PermissionGate>
            {actions}
            <PermissionGate module={module} action="create">
              <Button type="button" onClick={() => openForm()}>
                <Plus className="h-4 w-4" />
                {labels.create}
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-[minmax(0,1fr)_minmax(180px,auto)]">
          <Input
            placeholder={labels.searchPlaceholder}
            aria-label={labels.searchPlaceholder}
            value={request.search ?? ""}
            onChange={(event) => onRequestChange({ ...request, search: event.target.value, page: 1 })}
          />
          <Select
            aria-label="Status"
            value={request.active}
            onChange={(event) =>
              onRequestChange({
                ...request,
                active: event.target.value as PlatformListRequest<TSort>["active"],
                page: 1,
              })
            }
          >
            {activeStates.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
        </div>
        {query.isError ? <ErrorState error={query.error} /> : null}
        {query.isLoading || query.data ? (
          <div className="surface-panel overflow-hidden rounded-2xl">
            <DataTable
              items={query.data?.data ?? []}
              columns={allColumns}
              getRowId={(item) => item.id}
              isLoading={query.isLoading}
              sort={request.sort}
              onSortChange={(sort) => onRequestChange({ ...request, sort, page: 1 })}
            />
            {query.data ? (
              <Pagination meta={query.data.meta} onPageChange={(page) => onRequestChange({ ...request, page })} />
            ) : null}
          </div>
        ) : null}
      </div>
      <Dialog
        open={formOpen}
        title={editing ? labels.editTitle : labels.createTitle}
        description={labels.dialogDescription}
        onClose={closeForm}
      >
        {renderForm({ item: editing, onSubmit: submit, onCancel: closeForm })}
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete record"
        description={t(deleteDescription).replace("{name}", () => deleteTarget?.name ?? "")}
        confirmLabel="Delete"
        destructive
        pending={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </RouteGuard>
  );
}
