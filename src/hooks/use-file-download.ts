"use client";

import { useMutation } from "@tanstack/react-query";
import { downloadBlob } from "@/lib/utils";
import type { FileDownload } from "@/services/api-client";

/** Downloads a file from the API; errors are shown as a toast like every failed mutation. */
export function useFileDownload() {
  return useMutation({
    mutationFn: async ({ load, fallbackName }: { load: () => Promise<FileDownload>; fallbackName: string }) => {
      const { blob, filename } = await load();
      downloadBlob(filename ?? fallbackName, blob);
    },
  });
}
