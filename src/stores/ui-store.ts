"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale } from "@/i18n/translations";
import type { EntityId } from "@/types/domain";

export type ThemePreference = "light" | "dark" | "system";

export type TablePreference = {
  density: "comfortable" | "compact";
  pageSize: number;
};

type UiState = {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: ThemePreference;
  locale: Locale;
  selectedWarehouseId: EntityId | "all";
  tablePreferences: Record<string, TablePreference>;
  tempFilters: Record<string, string>;
  setSidebarCollapsed: (value: boolean) => void;
  setMobileSidebarOpen: (value: boolean) => void;
  setTheme: (theme: ThemePreference) => void;
  setLocale: (locale: Locale) => void;
  setSelectedWarehouseId: (warehouseId: EntityId | "all") => void;
  setTablePreference: (tableId: string, preference: Partial<TablePreference>) => void;
  setTempFilter: (key: string, value: string) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      theme: "system",
      locale: "sq",
      selectedWarehouseId: "all",
      tablePreferences: {},
      tempFilters: {},
      setSidebarCollapsed: (value) => set({ sidebarCollapsed: value }),
      setMobileSidebarOpen: (value) => set({ mobileSidebarOpen: value }),
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setSelectedWarehouseId: (warehouseId) => set({ selectedWarehouseId: warehouseId }),
      setTablePreference: (tableId, preference) =>
        set((state) => ({
          tablePreferences: {
            ...state.tablePreferences,
            [tableId]: {
              ...(state.tablePreferences[tableId] ?? {
                density: "comfortable",
                pageSize: 10,
              }),
              ...preference,
            },
          },
        })),
      setTempFilter: (key, value) =>
        set((state) => ({
          tempFilters: {
            ...state.tempFilters,
            [key]: value,
          },
        })),
    }),
    {
      name: "ag-market-ui",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        locale: state.locale,
        selectedWarehouseId: state.selectedWarehouseId,
        tablePreferences: state.tablePreferences,
      }),
    },
  ),
);
