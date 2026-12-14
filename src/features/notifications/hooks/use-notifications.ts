"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  notificationsService,
  type NotificationListRequest,
  type UpsertNotificationInput,
} from "@/services/notifications-service";
import type { EntityId } from "@/types/domain";

export function useNotifications(request: NotificationListRequest) {
  return useQuery({
    queryKey: queryKeys.notifications.list(request),
    queryFn: () => notificationsService.list(request),
  });
}

export function useNotificationMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications.lists() });
    queryClient.invalidateQueries({ queryKey: queryKeys.settings.overview() });
  };

  return {
    createNotification: useMutation({
      mutationFn: (input: UpsertNotificationInput) => notificationsService.create(input),
      onSuccess: invalidate,
    }),
    updateNotification: useMutation({
      mutationFn: ({
        notificationId,
        input,
      }: {
        notificationId: EntityId;
        input: UpsertNotificationInput;
      }) => notificationsService.update(notificationId, input),
      onSuccess: invalidate,
    }),
    setNotificationRead: useMutation({
      mutationFn: ({ notificationId, read }: { notificationId: EntityId; read: boolean }) =>
        notificationsService.setRead(notificationId, read),
      onSuccess: invalidate,
    }),
    bulkSetNotificationRead: useMutation({
      mutationFn: ({ notificationIds, read }: { notificationIds: readonly EntityId[]; read: boolean }) =>
        notificationsService.bulkSetRead(notificationIds, read),
      onSuccess: invalidate,
    }),
    markAllNotificationsRead: useMutation({
      mutationFn: notificationsService.markAllRead,
      onSuccess: invalidate,
    }),
    deleteNotification: useMutation({
      mutationFn: (notificationId: EntityId) => notificationsService.delete(notificationId),
      onSuccess: invalidate,
    }),
    bulkDeleteNotifications: useMutation({
      mutationFn: (notificationIds: readonly EntityId[]) => notificationsService.bulkDelete(notificationIds),
      onSuccess: invalidate,
    }),
    exportNotifications: useMutation({
      mutationFn: (request: NotificationListRequest) => notificationsService.exportCsv(request),
    }),
  };
}
