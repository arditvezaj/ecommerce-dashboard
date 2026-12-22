"use client";

import { Select } from "@/components/ui/select";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { useStaffOptions } from "@/features/orders/hooks/use-orders";
import { useI18n } from "@/i18n/i18n-provider";
import { useAuthStore } from "@/stores/auth-store";
import type { EntityId } from "@/types/domain";

/** Who handles something. Without users:view people can only take it or let it go. */
export function AssigneeSelect({
  assignedId,
  assignedName,
  disabled,
  onAssign,
}: {
  assignedId: EntityId | null;
  /** The name when the API sends it; otherwise it comes from the staff list. */
  assignedName?: string;
  disabled?: boolean;
  onAssign: (userId: EntityId | null) => void;
}) {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const staffQuery = useStaffOptions(useCan("users", "view"));
  const options = new Map((staffQuery.data ?? []).map((member) => [member.id, member.name]));
  if (user) {
    options.set(user.id, `${user.name} (${t("you")})`);
  }
  if (assignedId && !options.has(assignedId)) {
    options.set(assignedId, assignedName ?? t("A colleague"));
  }

  return (
    <Select
      aria-label="Assigned to"
      value={assignedId ?? ""}
      disabled={disabled}
      onChange={(event) => onAssign(event.target.value || null)}
    >
      <option value="">Nobody</option>
      {[...options].map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  );
}
