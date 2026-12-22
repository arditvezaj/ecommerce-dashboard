import { requestJson } from "@/services/api-client";
import { platformListQuery, type PlatformListRequest } from "@/services/settings-service";
import type { PaginatedResponse } from "@/types/api";
import type { CreatedGiftCard, EntityId, GiftCard, GiftCardDetail } from "@/types/domain";

export type GiftCardSortField = "createdAt";
export type GiftCardListRequest = PlatformListRequest<GiftCardSortField>;

export type CreateGiftCardInput = {
  amount: number;
  recipientEmail?: string;
  recipientName?: string;
  message?: string;
  expiresAt?: string;
};

export type UpdateGiftCardInput = { active?: boolean; expiresAt?: string | null };

const cardPath = (id: EntityId) => `/gift-cards/${encodeURIComponent(id)}`;

export const giftCardsService = {
  async list(request: GiftCardListRequest): Promise<PaginatedResponse<GiftCard>> {
    return requestJson<PaginatedResponse<GiftCard>>({ path: "/gift-cards", query: platformListQuery(request) });
  },

  async detail(id: EntityId): Promise<GiftCardDetail> {
    return requestJson<GiftCardDetail>({ path: cardPath(id) });
  },

  /** The only answer that contains the code; the API keeps just a hash of it. */
  async create(input: CreateGiftCardInput): Promise<CreatedGiftCard> {
    return requestJson<CreatedGiftCard, CreateGiftCardInput>({ method: "POST", path: "/gift-cards", body: input });
  },

  async update(id: EntityId, input: UpdateGiftCardInput): Promise<GiftCard> {
    return requestJson<GiftCard, UpdateGiftCardInput>({ method: "PATCH", path: cardPath(id), body: input });
  },
};
