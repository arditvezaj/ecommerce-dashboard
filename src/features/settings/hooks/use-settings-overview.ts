"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  settingsService,
  type PaymentMethodSortField,
  type PlatformListRequest,
  type ShippingMethodSortField,
  type TaxRuleSortField,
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

export function useTaxRules(request: PlatformListRequest<TaxRuleSortField>) {
  return useQuery({
    queryKey: queryKeys.settings.list("taxes", request),
    queryFn: () => settingsService.listTaxRules(request),
  });
}

export function useShippingMethods(request: PlatformListRequest<ShippingMethodSortField>) {
  return useQuery({
    queryKey: queryKeys.settings.list("shipping", request),
    queryFn: () => settingsService.listShippingMethods(request),
  });
}

export function usePaymentMethods(request: PlatformListRequest<PaymentMethodSortField>) {
  return useQuery({
    queryKey: queryKeys.settings.list("payments", request),
    queryFn: () => settingsService.listPaymentMethods(request),
  });
}

export function useSettingsMutations() {
  const queryClient = useQueryClient();
  // Covers the overview and the tax, transport and payment list pages.
  const invalidateSettings = () => queryClient.invalidateQueries({ queryKey: queryKeys.settings.all() });

  return {
    updateSettings: useMutation({
      mutationFn: (input: AppSettings) => settingsService.updateSettings(input),
      onSuccess: invalidateSettings,
    }),
    createTaxRule: useMutation({
      mutationFn: (input: UpsertTaxRuleInput) => settingsService.createTaxRule(input),
      onSuccess: invalidateSettings,
    }),
    updateTaxRule: useMutation({
      mutationFn: ({ taxRuleId, input }: { taxRuleId: string; input: UpsertTaxRuleInput }) =>
        settingsService.updateTaxRule(taxRuleId, input),
      onSuccess: invalidateSettings,
    }),
    deleteTaxRule: useMutation({
      mutationFn: (taxRuleId: string) => settingsService.deleteTaxRule(taxRuleId),
      onSuccess: invalidateSettings,
    }),
    createShippingMethod: useMutation({
      mutationFn: (input: UpsertShippingMethodInput) => settingsService.createShippingMethod(input),
      onSuccess: invalidateSettings,
    }),
    updateShippingMethod: useMutation({
      mutationFn: ({ methodId, input }: { methodId: string; input: UpsertShippingMethodInput }) =>
        settingsService.updateShippingMethod(methodId, input),
      onSuccess: invalidateSettings,
    }),
    deleteShippingMethod: useMutation({
      mutationFn: (methodId: string) => settingsService.deleteShippingMethod(methodId),
      onSuccess: invalidateSettings,
    }),
    createPaymentMethod: useMutation({
      mutationFn: (input: UpsertPaymentMethodInput) => settingsService.createPaymentMethod(input),
      onSuccess: invalidateSettings,
    }),
    updatePaymentMethod: useMutation({
      mutationFn: ({ methodId, input }: { methodId: string; input: UpsertPaymentMethodInput }) =>
        settingsService.updatePaymentMethod(methodId, input),
      onSuccess: invalidateSettings,
    }),
    deletePaymentMethod: useMutation({
      mutationFn: (methodId: string) => settingsService.deletePaymentMethod(methodId),
      onSuccess: invalidateSettings,
    }),
    approveReview: useMutation({
      mutationFn: (reviewId: string) => settingsService.approveReview(reviewId),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.reviews.lists() });
        return invalidateSettings();
      },
    }),
  };
}
