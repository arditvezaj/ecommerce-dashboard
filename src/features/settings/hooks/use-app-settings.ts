"use client";

import { useCallback } from "react";
import { useSettingsOverview } from "@/features/settings/hooks/use-settings-overview";
import { formatCurrency } from "@/lib/utils";
import { defaultSettings } from "@/services/settings-service";
import type { AppSettings } from "@/types/domain";

/**
 * The store settings every screen should follow. Reads the shared settings
 * overview query, so saving settings updates the whole app at once.
 */
export function useAppSettings(): AppSettings {
  const overviewQuery = useSettingsOverview();
  return overviewQuery.data?.settings ?? defaultSettings;
}

/** Formats amounts in the store's configured currency. */
export function useCurrencyFormatter() {
  const { defaultCurrency } = useAppSettings();
  return useCallback((value: number) => formatCurrency(value, defaultCurrency), [defaultCurrency]);
}
