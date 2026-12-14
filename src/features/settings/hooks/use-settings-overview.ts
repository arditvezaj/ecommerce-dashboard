"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  settingsService,
  type UpsertPaymentMethodInput,
  type UpsertShippingMethodInput,
  type UpsertTaxRuleInput,
} from "@/services/settings-service";
import type { AppSettings } from "@/types/domain";

export function useSettingsOverview() {
  return useQuery({
    queryKey: queryKeys.settings.overview(),
    queryFn: settingsService.overview,
  });
}

export function useSettingsMutations() {
  const queryClient = useQueryClient();
  const invalidateOverview = () => queryClient.invalidateQueries({ queryKey: queryKeys.settings.overview() });

  return {
    updateSettings: useMutation({
      mutationFn: (input: AppSettings) => settingsService.updateSettings(input),
      onSuccess: invalidateOverview,
    }),
    createTaxRule: useMutation({
      mutationFn: (input: UpsertTaxRuleInput) => settingsService.createTaxRule(input),
      onSuccess: invalidateOverview,
    }),
    updateTaxRule: useMutation({
      mutationFn: ({ taxRuleId, input }: { taxRuleId: string; input: UpsertTaxRuleInput }) =>
        settingsService.updateTaxRule(taxRuleId, input),
      onSuccess: invalidateOverview,
    }),
    deleteTaxRule: useMutation({
      mutationFn: (taxRuleId: string) => settingsService.deleteTaxRule(taxRuleId),
      onSuccess: invalidateOverview,
    }),
    createShippingMethod: useMutation({
      mutationFn: (input: UpsertShippingMethodInput) => settingsService.createShippingMethod(input),
      onSuccess: invalidateOverview,
    }),
    updateShippingMethod: useMutation({
      mutationFn: ({ methodId, input }: { methodId: string; input: UpsertShippingMethodInput }) =>
        settingsService.updateShippingMethod(methodId, input),
      onSuccess: invalidateOverview,
    }),
    deleteShippingMethod: useMutation({
      mutationFn: (methodId: string) => settingsService.deleteShippingMethod(methodId),
      onSuccess: invalidateOverview,
    }),
    createPaymentMethod: useMutation({
      mutationFn: (input: UpsertPaymentMethodInput) => settingsService.createPaymentMethod(input),
      onSuccess: invalidateOverview,
    }),
    updatePaymentMethod: useMutation({
      mutationFn: ({ methodId, input }: { methodId: string; input: UpsertPaymentMethodInput }) =>
        settingsService.updatePaymentMethod(methodId, input),
      onSuccess: invalidateOverview,
    }),
    deletePaymentMethod: useMutation({
      mutationFn: (methodId: string) => settingsService.deletePaymentMethod(methodId),
      onSuccess: invalidateOverview,
    }),
    approveReview: useMutation({
      mutationFn: (reviewId: string) => settingsService.approveReview(reviewId),
      onSuccess: invalidateOverview,
    }),
  };
}
