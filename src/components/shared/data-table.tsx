"use client";

import { ArrowDownUp, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { useI18n } from "@/i18n/i18n-provider";
import type { SortDescriptor } from "@/types/api";

export type DataTableColumn<TItem, TSort extends string> = {
  id: string;
  header: string;
  cell: (item: TItem) => React.ReactNode;
  sortable?: TSort;
  className?: string;
};

export function DataTable<TItem, TSort extends string>({
  items,
  columns,
  getRowId,
  isLoading,
  selectedIds = [],
  onSelectionChange,
  sort,
  onSortChange,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your filters or create a new record.",
}: {
  items: readonly TItem[];
  columns: readonly DataTableColumn<TItem, TSort>[];
  getRowId: (item: TItem) => string;
  isLoading?: boolean;
  selectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  sort?: SortDescriptor<TSort>;
  onSortChange?: (sort: SortDescriptor<TSort>) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const { t } = useI18n();
  const allVisibleSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(getRowId(item)));

  const toggleAll = () => {
    if (!onSelectionChange) {
      return;
    }

    if (allVisibleSelected) {
      onSelectionChange(selectedIds.filter((id) => !items.some((item) => getRowId(item) === id)));
      return;
    }

    onSelectionChange(Array.from(new Set([...selectedIds, ...items.map(getRowId)])));
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange) {
      return;
    }

    onSelectionChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <Table className="visual-table">
      <TableHeader>
        <TableRow>
          {onSelectionChange ? (
            <TableHead className="w-10">
              <Checkbox
                aria-label={t("Select all visible rows")}
                checked={allVisibleSelected}
                onChange={toggleAll}
              />
            </TableHead>
          ) : null}
          {columns.map((column) => (
            <TableHead key={column.id} className={column.className}>
              {column.sortable !== undefined && onSortChange ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ml-2"
                  onClick={() => {
                    const field = column.sortable;
                    if (field === undefined) {
                      return;
                    }
                    onSortChange({
                      field,
                      direction:
                        sort?.field === field && sort?.direction === "asc" ? "desc" : "asc",
                    });
                  }}
                >
                  {t(column.header)}
                  <ArrowDownUp className="h-3.5 w-3.5" />
                </Button>
              ) : (
                t(column.header)
              )}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const rowId = getRowId(item);
          return (
            <TableRow key={rowId}>
              {onSelectionChange ? (
                <TableCell className="w-10">
                  <Checkbox
                    aria-label={`${t("Select row")} ${rowId}`}
                    checked={selectedIds.includes(rowId)}
                    onChange={() => toggleRow(rowId)}
                  />
                </TableCell>
              ) : null}
              {columns.map((column) => (
                <TableCell key={column.id} className={column.className}>
                  {column.cell(item)}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
