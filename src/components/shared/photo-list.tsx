"use client";

import { useI18n } from "@/i18n/i18n-provider";

/** Customer photos; each opens full size in a new tab. */
export function PhotoList({ photos }: { photos: readonly string[] }) {
  const { t } = useI18n();
  const safe = photos.filter((url) => /^https?:\/\//i.test(url));

  return (
    <ul className="flex flex-wrap gap-2">
      {safe.map((url, index) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`${t("Photo")} ${index + 1}`}
              loading="lazy"
              className="h-20 w-20 rounded-lg border border-border bg-muted object-cover hover:opacity-90"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
