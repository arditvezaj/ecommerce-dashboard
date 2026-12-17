"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";

/** How many records each settings list shows before linking to its own page. */
const LIST_PREVIEW_SIZE = 4;

/**
 * Shows the first few records of a list with a bottom link to the full page.
 * Leave `showCount` off when the API caps the list, as its length is not the total.
 */
export function ListPreview<TItem>({
  items,
  href,
  showCount = false,
  renderItem,
}: {
  items: readonly TItem[];
  href: string;
  showCount?: boolean;
  renderItem: (item: TItem) => React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <>
      <div className="grid gap-3 p-4">
        {items.length > 0 ? (
          items.slice(0, LIST_PREVIEW_SIZE).map(renderItem)
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("No records found")}</p>
        )}
      </div>
      <div className="mt-auto border-t border-border p-3">
        <Link
          href={href}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {t("View all")}
          {showCount && items.length > 0 ? ` (${items.length})` : null}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </>
  );
}
