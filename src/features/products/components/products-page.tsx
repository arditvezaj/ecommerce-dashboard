"use client";

import { FileDown, PackagePlus, Pencil, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useBrands, useCategories } from "@/features/categories/hooks/use-catalog";
import { ProductForm } from "@/features/products/components/product-form";
import { ProductImportDialog } from "@/features/products/components/product-import-dialog";
import { useProductMutations, useProducts } from "@/features/products/hooks/use-products";
import { useI18n } from "@/i18n/i18n-provider";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { downloadCsvExport, formatDate, formatNumber } from "@/lib/utils";
import type { ProductListRequest, ProductSortField } from "@/services/products-service";
import { useToastStore } from "@/stores/toast-store";
import type { Product, ProductStatus } from "@/types/domain";

const productStatuses: Array<ProductStatus | "all"> = ["all", "draft", "active", "archived", "out-of-stock"];

export function ProductsPage() {
  const [request, setRequest] = useState<ProductListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    status: "all",
    categoryId: "all",
    brandId: "all",
    lowStockOnly: false,
    sort: { field: "updatedAt", direction: "desc" },
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const productsQuery = useProducts(request);
  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();
  const mutations = useProductMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();

  const columns = useMemo<readonly DataTableColumn<Product, ProductSortField>[]>(
    () => [
      {
        id: "name",
        header: "Product",
        sortable: "name",
        cell: (product) => (
          <div>
            <p className="font-medium">{product.name}</p>
            <p className="text-xs text-muted-foreground">{product.sku}</p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: "status",
        cell: (product) => <StatusBadge value={product.status} />,
      },
      {
        id: "price",
        header: "Price",
        sortable: "basePrice",
        cell: (product) => formatCurrency(product.discountPrice ?? product.basePrice),
      },
      {
        id: "stock",
        header: "Stock",
        sortable: "stockQuantity",
        cell: (product) => (
          <span className={product.stockQuantity <= product.lowStockThreshold ? "text-warning" : ""}>
            {formatNumber(product.stockQuantity)}
          </span>
        ),
      },
      {
        id: "updated",
        header: "Updated",
        sortable: "updatedAt",
        cell: (product) => formatDate(product.updatedAt),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (product) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="products" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingProduct(product);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="products" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                title={t("Delete product")}
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => {
                  setSelectedIds([product.id]);
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
        className: "text-right",
      },
    ],
    [formatCurrency, t],
  );

  const submitProduct = async (input: Parameters<typeof mutations.createProduct.mutateAsync>[0]) => {
    if (editingProduct) {
      await mutations.updateProduct.mutateAsync({ productId: editingProduct.id, input });
      pushToast({ tone: "success", title: "Product updated" });
    } else {
      await mutations.createProduct.mutateAsync(input);
      pushToast({ tone: "success", title: "Product created" });
    }
    setFormOpen(false);
    setEditingProduct(undefined);
  };

  const exportProducts = () => {
    mutations.exportProducts.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "products.csv");
        pushToast({ tone: "success", title: "Products exported" });
      },
    });
  };

  const bulkStatusChange = (status: ProductStatus) => {
    mutations.bulkUpdateProductStatus.mutate(
      { productIds: selectedIds, status },
      {
        onSuccess: () => {
          pushToast({ tone: "success", title: "Status updated" });
          setSelectedIds([]);
        },
      },
    );
  };

  const confirmDelete = () => {
    mutations.bulkDeleteProducts.mutate(selectedIds, {
      onSuccess: (result) => {
        pushToast({
          tone: "success",
          title: "Products deleted",
          description: `${result.affectedIds.length} ${t("product records removed.")}`,
        });
        setSelectedIds([]);
        setDeleteOpen(false);
      },
    });
  };

  return (
    <RouteGuard module="products" action="view">
      <PageHeader
        title="Product Management"
        description="Create, edit, filter, bulk update, delete, and export catalog products."
        actions={
          <>
            <PermissionGate module="products" action="export">
              <Button type="button" variant="outline" onClick={exportProducts} disabled={mutations.exportProducts.isPending}>
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
            <PermissionGate module="products" action="create">
              <Button type="button" variant="outline" onClick={() => setImportOpen(true)}>
                <Upload className="h-4 w-4" />
                Import
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setEditingProduct(undefined);
                  setFormOpen(true);
                }}
              >
                <PackagePlus className="h-4 w-4" />
                New product
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricChip label="Total results" value={formatNumber(productsQuery.data?.meta.totalItems ?? 0)} tone="teal" />
          <MetricChip
            label="Low stock visible"
            value={formatNumber((productsQuery.data?.data ?? []).filter((product) => product.stockQuantity <= product.lowStockThreshold).length)}
            tone="amber"
          />
          <MetricChip
            label="Featured visible"
            value={formatNumber((productsQuery.data?.data ?? []).filter((product) => product.featured).length)}
            tone="indigo"
          />
          <MetricChip label="Selected" value={formatNumber(selectedIds.length)} tone="rose" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2 xl:grid-cols-[minmax(200px,1fr)_repeat(3,minmax(11.5rem,auto))_auto]">
          <Input
            placeholder="Search products, SKUs, slugs..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.status}
            onChange={(event) =>
              setRequest((current) => ({ ...current, status: event.target.value as ProductStatus | "all", page: 1 }))
            }
          >
            {productStatuses.map((status) => (
              <option key={status} value={status}>
                {t(status).replace(/-/g, " ")}
              </option>
            ))}
          </Select>
          <Select
            value={request.categoryId}
            onChange={(event) => setRequest((current) => ({ ...current, categoryId: event.target.value, page: 1 }))}
          >
            <option value="all">All categories</option>
            {categoriesQuery.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            value={request.brandId}
            onChange={(event) => setRequest((current) => ({ ...current, brandId: event.target.value, page: 1 }))}
          >
            <option value="all">All brands</option>
            {brandsQuery.data?.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </Select>
          <label className="flex h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={request.lowStockOnly}
              onChange={(event) =>
                setRequest((current) => ({ ...current, lowStockOnly: event.target.checked, page: 1 }))
              }
            />
            {t("Low stock")}
          </label>
        </div>
        {selectedIds.length > 0 ? (
          <div className="surface-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
            <span className="text-sm text-muted-foreground">{selectedIds.length} {t("selected")}</span>
            <div className="flex flex-wrap gap-2">
              <PermissionGate module="products" action="update">
                <Button type="button" variant="outline" size="sm" onClick={() => bulkStatusChange("active")}>
                  Mark active
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => bulkStatusChange("archived")}>
                  Archive
                </Button>
              </PermissionGate>
              <PermissionGate module="products" action="delete">
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete selected
                </Button>
              </PermissionGate>
            </div>
          </div>
        ) : null}
        {productsQuery.isError ? <ErrorState error={productsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={productsQuery.data?.data ?? []}
            columns={columns}
            getRowId={(product) => product.id}
            isLoading={productsQuery.isLoading}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
          />
          {productsQuery.data ? (
            <Pagination
              meta={productsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title={editingProduct ? "Edit product" : "Create product"}
        description="Product data maps to the NestJS product DTO contract."
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(undefined);
        }}
      >
        <ProductForm
          product={editingProduct}
          categories={categoriesQuery.data ?? []}
          brands={brandsQuery.data ?? []}
          pending={mutations.createProduct.isPending || mutations.updateProduct.isPending}
          onSubmit={submitProduct}
          onCancel={() => {
            setFormOpen(false);
            setEditingProduct(undefined);
          }}
        />
      </Dialog>
      {importOpen ? <ProductImportDialog onClose={() => setImportOpen(false)} /> : null}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete products"
        description="Selected products will be removed from the catalog."
        confirmLabel="Delete"
        destructive
        pending={mutations.bulkDeleteProducts.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </RouteGuard>
  );
}
