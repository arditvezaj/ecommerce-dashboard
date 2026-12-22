"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { reportsService, type ReportName, type ReportRequest } from "@/services/reports-service";

export function useReport<TName extends ReportName>(name: TName, request: ReportRequest) {
  return useQuery({
    queryKey: queryKeys.reports.detail(name, request),
    queryFn: () => reportsService.get(name, request),
  });
}

export function useReportExport() {
  return useMutation({
    mutationFn: ({ name, request }: { name: ReportName; request: ReportRequest }) =>
      reportsService.exportCsv(name, request),
  });
}
