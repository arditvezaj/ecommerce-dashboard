import type { EntityId } from "@/types/domain";

export type SortDirection = "asc" | "desc";

export type SortDescriptor<TSort extends string = string> = {
  field: TSort;
  direction: SortDirection;
};

export type PageRequest<TSort extends string = string> = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: SortDescriptor<TSort>;
};

export type PageMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type PaginatedResponse<TItem> = {
  data: TItem[];
  meta: PageMeta;
};

/** One problem with the submitted data, already in the dashboard language (Accept-Language). */
export type ValidationIssue = string;

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "SERVER_ERROR";

export type ApiErrorResponse = {
  code: ApiErrorCode;
  /** Stable identifier of the exact error, e.g. "brand.notFound"; the same in every language. */
  errorKey?: string;
  /** Human-readable, in the language sent as Accept-Language. */
  message: string;
  issues?: ValidationIssue[];
  requestId?: string;
};

export type ApiMode = "mock" | "rest";

export type BulkActionResult = {
  affectedIds: EntityId[];
  skippedIds: EntityId[];
};

export type CsvExportResponse = {
  content: string;
  filename: string;
  mimeType: "text/csv" | string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
};

export type AuthSession = AuthTokens & {
  userId: EntityId;
};
