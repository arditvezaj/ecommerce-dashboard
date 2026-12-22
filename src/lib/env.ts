import type { ApiMode } from "@/types/api";

const apiMode = (process.env.NEXT_PUBLIC_API_MODE ?? "rest") as ApiMode;

export const env = {
  apiMode,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000",
  accessTokenStorageKey:
    process.env.NEXT_PUBLIC_ACCESS_TOKEN_STORAGE_KEY ?? "ag-market.access-token",
  refreshTokenStorageKey:
    process.env.NEXT_PUBLIC_REFRESH_TOKEN_STORAGE_KEY ?? "ag-market.refresh-token",
};
