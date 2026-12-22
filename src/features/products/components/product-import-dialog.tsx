"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { MetricChip } from "@/components/shared/section-panel";
import { useProductMutations } from "@/features/products/hooks/use-products";
import { useI18n } from "@/i18n/i18n-provider";
import type { ProductImportResult } from "@/services/products-service";
import { useToastStore } from "@/stores/toast-store";

/** The API's limit. */
const MAX_BYTES = 2 * 1024 * 1024;

function ImportResult({ result }: { result: ProductImportResult }) {
  const { t } = useI18n();

  return (
    <div className="space-y-3" role="status">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <MetricChip label="Rows" value={String(result.total)} tone="indigo" />
        <MetricChip label="New" value={String(result.created)} tone="teal" />
        <MetricChip label="Updated" value={String(result.updated)} tone="sky" />
        <MetricChip label="With errors" value={String(result.errors.length)} tone="amber" />
      </div>
      {result.errors.length ? (
        <div className="max-h-64 overflow-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2">{t("Line")}</th>
                <th className="px-3 py-2">{t("SKU")}</th>
                <th className="px-3 py-2">{t("Problem")}</th>
              </tr>
            </thead>
            <tbody>
              {result.errors.map((error) => (
                <tr key={`${error.row}:${error.sku}`} className="border-t border-border">
                  <td className="px-3 py-2 tabular-nums">{error.row}</td>
                  <td className="px-3 py-2">{error.sku}</td>
                  <td className="px-3 py-2">{error.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/** Checks the file first (nothing is saved), shows the bad rows, then imports. */
export function ProductImportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { importProducts } = useProductMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState<ProductImportResult | null>(null);
  const [imported, setImported] = useState<ProductImportResult | null>(null);
  const tooLarge = Boolean(file && file.size > MAX_BYTES);
  const pending = importProducts.isPending;
  const importable = checked ? checked.created + checked.updated : 0;

  return (
    <Dialog
      open
      title="Import products"
      description="A CSV file with a header row. Products are matched by SKU; empty cells leave the current value alone."
      onClose={onClose}
      className="max-w-2xl"
    >
      <div className="space-y-5">
        {imported ? null : (
          <>
            <FormField
              label="CSV file"
              htmlFor="import-file"
              error={tooLarge ? "The file is larger than 2 MB." : undefined}
            >
              <Input
                id="import-file"
                type="file"
                accept=".csv,text/csv"
                className="py-2"
                disabled={pending}
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null);
                  setChecked(null);
                }}
              />
            </FormField>
            <p className="text-xs text-muted-foreground">
              {t("The columns of the product export work: sku, name, basePrice, discountPrice, costPrice, taxRate, stock, category, brand, barcode, weightGrams and more.")}
            </p>
          </>
        )}
        {imported ? (
          <>
            <p className="text-sm font-medium">{t("The import is finished.")}</p>
            <ImportResult result={imported} />
          </>
        ) : checked ? (
          <>
            <p className="text-sm">
              {t(
                checked.errors.length
                  ? "Nothing is saved yet. Rows with errors are skipped; correct the file to import them too."
                  : "Nothing is saved yet. All rows are correct.",
              )}
            </p>
            <ImportResult result={checked} />
          </>
        ) : null}
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Close
          </Button>
          {imported ? null : checked ? (
            <Button
              type="button"
              disabled={!file || pending || importable === 0}
              onClick={() =>
                file &&
                importProducts.mutate(
                  { file, dryRun: false },
                  {
                    onSuccess: (result) => {
                      setImported(result);
                      pushToast({ tone: "success", title: "Products imported" });
                    },
                  },
                )
              }
            >
              <Upload className="h-4 w-4" />
              {pending ? "Importing..." : `${t("Import")} (${importable})`}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!file || tooLarge || pending}
              onClick={() => file && importProducts.mutate({ file, dryRun: true }, { onSuccess: setChecked })}
            >
              {pending ? "Checking..." : "Check file"}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
