import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CsvExportResponse } from "@/types/api";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency: string) {
  // Show cents only when there are any, so 4.99 is not displayed as 5.
  const hasCents = currency !== "HUF" && Math.round(value * 100) % 100 !== 0;
  const fractionDigits = hasCents ? 2 : 0;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/** Formats a rate stored as a percentage, e.g. 20 as "20%". */
export function formatPercent(value: number) {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)}%`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function downloadTextFile(filename: string, content: string, mimeType = "text/plain") {
  downloadBlob(filename, new Blob([content], { type: mimeType }));
}

/** Saves a blob through a temporary link, e.g. a PDF fetched with the auth header. */
export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsvExport(exportFile: CsvExportResponse, fallbackFilename: string) {
  downloadTextFile(
    exportFile.filename || fallbackFilename,
    exportFile.content,
    exportFile.mimeType || "text/csv",
  );
}
