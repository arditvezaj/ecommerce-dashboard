import { requestJson } from "@/services/api-client";
import type { ContentPage, EntityId, FaqItem } from "@/types/domain";

export type UpsertFaqInput = Omit<FaqItem, "id" | "createdAt" | "updatedAt">;
export type UpsertPageInput = Pick<ContentPage, "slug" | "title" | "body" | "translations" | "published">;

const faqPath = (id: EntityId) => `/faqs/${encodeURIComponent(id)}`;
const pagePath = (id: EntityId) => `/pages/${encodeURIComponent(id)}`;

/** Questions and answers, and the legal and information pages of the shop. */
export const contentService = {
  async listFaqs(): Promise<FaqItem[]> {
    return requestJson<FaqItem[]>({ path: "/faqs" });
  },

  async createFaq(input: UpsertFaqInput): Promise<FaqItem> {
    return requestJson<FaqItem, UpsertFaqInput>({ method: "POST", path: "/faqs", body: input });
  },

  async updateFaq(id: EntityId, input: UpsertFaqInput): Promise<FaqItem> {
    return requestJson<FaqItem, UpsertFaqInput>({ method: "PATCH", path: faqPath(id), body: input });
  },

  async deleteFaq(id: EntityId): Promise<void> {
    await requestJson<unknown>({ method: "DELETE", path: faqPath(id) });
  },

  async listPages(): Promise<ContentPage[]> {
    return requestJson<ContentPage[]>({ path: "/pages" });
  },

  async createPage(input: UpsertPageInput): Promise<ContentPage> {
    return requestJson<ContentPage, UpsertPageInput>({ method: "POST", path: "/pages", body: input });
  },

  async updatePage(id: EntityId, input: UpsertPageInput): Promise<ContentPage> {
    return requestJson<ContentPage, UpsertPageInput>({ method: "PATCH", path: pagePath(id), body: input });
  },

  async deletePage(id: EntityId): Promise<void> {
    await requestJson<unknown>({ method: "DELETE", path: pagePath(id) });
  },
};
