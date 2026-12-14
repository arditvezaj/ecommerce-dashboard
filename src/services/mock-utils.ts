import { ApiError } from "@/lib/errors";
import type { PageRequest, PaginatedResponse, SortDescriptor } from "@/types/api";

const MOCK_LATENCY_MS = 220;

export function waitForMockLatency() {
  return new Promise((resolve) => globalThis.setTimeout(resolve, MOCK_LATENCY_MS));
}

export function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function notFound(message: string): never {
  throw new ApiError({
    code: "NOT_FOUND",
    message,
  });
}

export function conflict(message: string): never {
  throw new ApiError({
    code: "CONFLICT",
    message,
  });
}

export function filterBySearch<TItem>(
  items: readonly TItem[],
  search: string | undefined,
  selector: (item: TItem) => readonly string[],
) {
  if (!search?.trim()) {
    return [...items];
  }

  const normalizedSearch = search.trim().toLowerCase();
  return items.filter((item) =>
    selector(item).some((value) => value.toLowerCase().includes(normalizedSearch)),
  );
}

export function sortByField<TItem, TSort extends string>(
  items: readonly TItem[],
  sort: SortDescriptor<TSort> | undefined,
  selector: (item: TItem, field: TSort) => string | number | boolean,
) {
  if (!sort) {
    return [...items];
  }

  return [...items].sort((first, second) => {
    const firstValue = selector(first, sort.field);
    const secondValue = selector(second, sort.field);
    const comparison = String(firstValue).localeCompare(String(secondValue), undefined, {
      numeric: true,
      sensitivity: "base",
    });

    return sort.direction === "asc" ? comparison : comparison * -1;
  });
}

export function paginate<TItem>(items: readonly TItem[], request: PageRequest<string>): PaginatedResponse<TItem> {
  const page = Math.max(1, request.page);
  const pageSize = Math.max(1, request.pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize;

  return {
    data: items.slice(start, start + pageSize),
    meta: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

export function applyListRequest<TItem, TSort extends string>(
  items: readonly TItem[],
  request: PageRequest<TSort>,
  searchSelector: (item: TItem) => readonly string[],
  sortSelector: (item: TItem, field: TSort) => string | number | boolean,
) {
  const filtered = filterBySearch(items, request.search, searchSelector);
  const sorted = sortByField(filtered, request.sort, sortSelector);
  return paginate(sorted, request as PageRequest<string>);
}
