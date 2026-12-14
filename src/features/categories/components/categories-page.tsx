"use client";

import { FolderTree, FolderPlus, Pencil, Tag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip, SectionPanel } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { BrandForm, CategoryForm } from "@/features/categories/components/category-brand-forms";
import { useBrands, useCatalogMutations, useCategories } from "@/features/categories/hooks/use-catalog";
import { useToastStore } from "@/stores/toast-store";
import type { Brand, Category } from "@/types/domain";

type DialogState =
  | { type: "category"; item?: Category }
  | { type: "brand"; item?: Brand }
  | null;

export function CategoriesPage() {
  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();
  const mutations = useCatalogMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [dialogState, setDialogState] = useState<DialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<DialogState>(null);

  const categoryColumns = useMemo<readonly DataTableColumn<Category, string>[]>(
    () => [
      {
        id: "name",
        header: "Category",
        cell: (category) => (
          <div>
            <p className="font-medium">{category.name}</p>
            <p className="text-xs text-muted-foreground">{category.slug}</p>
          </div>
        ),
      },
      {
        id: "parent",
        header: "Parent",
        cell: (category) =>
          categoriesQuery.data?.find((item) => item.id === category.parentId)?.name ?? "Top-level",
      },
      { id: "status", header: "Status", cell: (category) => <StatusBadge value={category.active ? "active" : "inactive"} /> },
      { id: "order", header: "Order", cell: (category) => category.displayOrder },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (category) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="categories" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setDialogState({ type: "category", item: category })}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="categories" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-950"
                onClick={() => setDeleteTarget({ type: "category", item: category })}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [categoriesQuery.data],
  );

  const brandColumns = useMemo<readonly DataTableColumn<Brand, string>[]>(
    () => [
      {
        id: "name",
        header: "Brand",
        cell: (brand) => (
          <div>
            <p className="font-medium">{brand.name}</p>
            <p className="text-xs text-muted-foreground">{brand.slug}</p>
          </div>
        ),
      },
      { id: "status", header: "Status", cell: (brand) => <StatusBadge value={brand.active ? "active" : "inactive"} /> },
      { id: "order", header: "Order", cell: (brand) => brand.displayOrder },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (brand) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="categories" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setDialogState({ type: "brand", item: brand })}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="categories" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-950"
                onClick={() => setDeleteTarget({ type: "brand", item: brand })}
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

  const closeDialog = () => setDialogState(null);

  const confirmDelete = () => {
    if (!deleteTarget?.item) {
      return;
    }

    if (deleteTarget.type === "category") {
      mutations.deleteCategory.mutate(deleteTarget.item.id, {
        onSuccess: () => {
          pushToast({ tone: "success", title: "Category deleted" });
          setDeleteTarget(null);
        },
      });
    } else {
      mutations.deleteBrand.mutate(deleteTarget.item.id, {
        onSuccess: () => {
          pushToast({ tone: "success", title: "Brand deleted" });
          setDeleteTarget(null);
        },
      });
    }
  };

  return (
    <RouteGuard module="categories" action="view">
      <PageHeader
        title="Category and Brand Management"
        description="Maintain nested categories, brand metadata, slugs, imagery, active states, and display order."
        actions={
          <>
            <PermissionGate module="categories" action="create">
              <Button type="button" variant="outline" onClick={() => setDialogState({ type: "brand" })}>
                <Tag className="h-4 w-4" />
                New brand
              </Button>
              <Button type="button" onClick={() => setDialogState({ type: "category" })}>
                <FolderPlus className="h-4 w-4" />
                New category
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 p-4 sm:p-6">
        <div className="grid gap-3 md:grid-cols-4">
          <MetricChip label="Categories" value={String(categoriesQuery.data?.length ?? 0)} tone="teal" />
          <MetricChip
            label="Subcategories"
            value={String(categoriesQuery.data?.filter((category) => category.parentId).length ?? 0)}
            tone="indigo"
          />
          <MetricChip label="Brands" value={String(brandsQuery.data?.length ?? 0)} tone="rose" />
          <MetricChip
            label="Active brands"
            value={String(brandsQuery.data?.filter((brand) => brand.active).length ?? 0)}
            tone="amber"
          />
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
        <SectionPanel
          title="Categories"
          description="Nested storefront navigation, slugs, active states, and display order."
          icon={FolderTree}
          tone="teal"
        >
          {categoriesQuery.isError ? <ErrorState error={categoriesQuery.error} /> : null}
          <DataTable
            items={categoriesQuery.data ?? []}
            columns={categoryColumns}
            getRowId={(category) => category.id}
            isLoading={categoriesQuery.isLoading}
          />
        </SectionPanel>
        <SectionPanel
          title="Brands"
          description="Manufacturer metadata used by filtering, product pages, and imports."
          icon={Tag}
          tone="rose"
        >
          {brandsQuery.isError ? <ErrorState error={brandsQuery.error} /> : null}
          <DataTable
            items={brandsQuery.data ?? []}
            columns={brandColumns}
            getRowId={(brand) => brand.id}
            isLoading={brandsQuery.isLoading}
          />
        </SectionPanel>
        </div>
      </div>
      <Dialog
        open={Boolean(dialogState)}
        title={dialogState?.type === "brand" ? "Brand" : "Category"}
        onClose={closeDialog}
      >
        {dialogState?.type === "category" ? (
          <CategoryForm
            category={dialogState.item}
            categories={categoriesQuery.data ?? []}
            pending={mutations.createCategory.isPending || mutations.updateCategory.isPending}
            onCancel={closeDialog}
            onSubmit={async (input) => {
              if (dialogState.item) {
                await mutations.updateCategory.mutateAsync({ categoryId: dialogState.item.id, input });
                pushToast({ tone: "success", title: "Category updated" });
              } else {
                await mutations.createCategory.mutateAsync(input);
                pushToast({ tone: "success", title: "Category created" });
              }
              closeDialog();
            }}
          />
        ) : null}
        {dialogState?.type === "brand" ? (
          <BrandForm
            brand={dialogState.item}
            pending={mutations.createBrand.isPending || mutations.updateBrand.isPending}
            onCancel={closeDialog}
            onSubmit={async (input) => {
              if (dialogState.item) {
                await mutations.updateBrand.mutateAsync({ brandId: dialogState.item.id, input });
                pushToast({ tone: "success", title: "Brand updated" });
              } else {
                await mutations.createBrand.mutateAsync(input);
                pushToast({ tone: "success", title: "Brand created" });
              }
              closeDialog();
            }}
          />
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete record"
        description="This removes the selected catalog record from the backend."
        confirmLabel="Delete"
        destructive
        pending={mutations.deleteCategory.isPending || mutations.deleteBrand.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </RouteGuard>
  );
}
