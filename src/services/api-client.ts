"use client";

import { env } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import { translate } from "@/i18n/translations";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";
import { normalizeUser, type ApiUser } from "@/services/user-normalizer";
import type {
  ApiErrorCode,
  ApiErrorResponse,
  AuthTokens,
  BulkActionResult,
  CsvExportResponse,
  PageRequest,
  PaginatedResponse,
} from "@/types/api";

type RequestMethod = "GET" | "POST" | "PATCH" | "DELETE";

type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue | readonly QueryValue[]>;

type RequestOptions<TBody> = {
  method?: RequestMethod;
  path: string;
  query?: QueryParams;
  body?: TBody;
  auth?: boolean;
  retryOnUnauthorized?: boolean;
};

type FormRequestOptions = Omit<RequestOptions<FormData>, "body"> & {
  formData: FormData;
};

type AuthResult = {
  user: ApiUser;
  tokens: AuthTokens;
};

const apiBaseUrl = env.apiBaseUrl.replace(/\/$/, "");
let refreshPromise: Promise<string | null> | null = null;

const statusCodeMap: Record<number, ApiErrorCode> = {
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "VALIDATION_ERROR",
};

function appendQueryValue(params: URLSearchParams, key: string, value: QueryValue) {
  if (value === undefined || value === null || value === "") {
    return;
  }

  params.append(key, String(value));
}

export function buildQueryString(query: QueryParams | undefined) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    if (Array.isArray(value)) {
      value.forEach((item) => appendQueryValue(params, key, item));
    } else {
      appendQueryValue(params, key, value as QueryValue);
    }
  }

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

export function buildListQuery<TSort extends string>(
  request: PageRequest<TSort> & Record<string, unknown>,
): QueryParams {
  const { sort, ...rest } = request;
  const query: QueryParams = {
    page: request.page,
    pageSize: request.pageSize,
    search: request.search,
    sortField: sort?.field,
    sortDirection: sort?.direction,
  };

  for (const [key, value] of Object.entries(rest)) {
    if (["page", "pageSize", "search"].includes(key)) {
      continue;
    }

    if (value === "all" || value === false || value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      if (value.length > 0) {
        query[key] = value as readonly QueryValue[];
      }
      continue;
    }

    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      query[key] = value;
    }
  }

  return query;
}

export function listQueryBody<TSort extends string>(
  request: PageRequest<TSort> & Record<string, unknown>,
) {
  const query = buildListQuery(request);
  return Object.fromEntries(
    Object.entries(query).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.filter((item) => item !== undefined && item !== null) : value,
    ]),
  );
}

function buildUrl(path: string, query?: QueryParams) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}${normalizedPath}${buildQueryString(query)}`;
}

function authHeader(accessToken?: string | null): Record<string, string> {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

/** The dashboard language, so the API answers errors and validation messages in it. */
function languageHeader(): Record<string, string> {
  return { "Accept-Language": useUiStore.getState().locale };
}

function mergeHeaders(headers: HeadersInit | undefined, extraHeaders: Record<string, string>) {
  const merged = new Headers(headers);

  for (const [key, value] of Object.entries(extraHeaders)) {
    merged.set(key, value);
  }

  return merged;
}

async function parseJsonResponse<TResponse>(response: Response): Promise<TResponse> {
  if (response.status === 204) {
    return undefined as TResponse;
  }

  const text = await response.text();
  if (!text) {
    return undefined as TResponse;
  }

  return JSON.parse(text) as TResponse;
}

async function toApiError(response: Response): Promise<ApiError> {
  const fallback: ApiErrorResponse = {
    code: statusCodeMap[response.status] ?? "SERVER_ERROR",
    message: translate(useUiStore.getState().locale, "Something went wrong."),
    requestId: response.headers.get("x-request-id") ?? undefined,
  };

  const payload = await response
    .json()
    .catch(() => fallback) as Partial<ApiErrorResponse>;

  return new ApiError({
    code: payload.code ?? fallback.code,
    errorKey: payload.errorKey,
    message: payload.message ?? fallback.message,
    issues: payload.issues,
    requestId: payload.requestId ?? fallback.requestId,
  });
}

/** No answer about the token itself: worth trying again later, and no reason to sign out. */
export function isTemporaryStatus(status: number) {
  return status === 429 || status >= 500;
}

async function refreshAuthSession() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) {
    useAuthStore.getState().logout();
    return null;
  }

  refreshPromise = fetch(buildUrl("/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...languageHeader() },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (response) => {
      // The server is down, restarting or busy, not refusing the token: keep the session.
      if (isTemporaryStatus(response.status)) {
        return null;
      }

      if (!response.ok) {
        useAuthStore.getState().logout();
        return null;
      }

      const result = await parseJsonResponse<AuthResult>(response);
      useAuthStore.getState().setSession(normalizeUser(result.user), result.tokens);
      return result.tokens.accessToken;
    })
    // Offline or an unreadable answer: keep the session and let the request fail as it did.
    .catch(() => null)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

/** 401s about what the user typed: the session is fine, so a new token would not help. */
const CREDENTIAL_ERRORS: ReadonlySet<string> = new Set([
  "auth.passwordIncorrect",
  "auth.twoFactorInvalid",
  "auth.twoFactorRequired",
]);

async function isCredentialError(response: Response) {
  const payload = (await response
    .clone()
    .json()
    .catch(() => null)) as Partial<ApiErrorResponse> | null;
  return CREDENTIAL_ERRORS.has(payload?.errorKey ?? "");
}

async function fetchWithRefresh(
  path: string,
  init: RequestInit,
  query: QueryParams | undefined,
  auth: boolean,
  retryOnUnauthorized: boolean,
) {
  const accessToken = auth ? useAuthStore.getState().accessToken : null;
  const response = await fetch(buildUrl(path, query), {
    ...init,
    headers: mergeHeaders(init.headers, {
      ...languageHeader(),
      ...(auth ? authHeader(accessToken) : {}),
    }),
  });

  if (!auth || !retryOnUnauthorized || response.status !== 401 || (await isCredentialError(response))) {
    return response;
  }

  const nextAccessToken = await refreshAuthSession();
  if (!nextAccessToken) {
    return response;
  }

  return fetch(buildUrl(path, query), {
    ...init,
    headers: mergeHeaders(init.headers, { ...languageHeader(), ...authHeader(nextAccessToken) }),
  });
}

export async function requestJson<TResponse, TBody = unknown>({
  method = "GET",
  path,
  query,
  body,
  auth = true,
  retryOnUnauthorized = true,
}: RequestOptions<TBody>): Promise<TResponse> {
  const response = await fetchWithRefresh(
    path,
    {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    query,
    auth,
    retryOnUnauthorized,
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  return parseJsonResponse<TResponse>(response);
}

export async function requestFormData<TResponse>({
  method = "POST",
  path,
  query,
  formData,
  auth = true,
  retryOnUnauthorized = true,
}: FormRequestOptions): Promise<TResponse> {
  const response = await fetchWithRefresh(
    path,
    {
      method,
      body: formData,
    },
    query,
    auth,
    retryOnUnauthorized,
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  return parseJsonResponse<TResponse>(response);
}

export type FileDownload = {
  blob: Blob;
  /** From the server's Content-Disposition header; null when it sent none. */
  filename: string | null;
};

/** File name from a Content-Disposition header (`filename*=` preferred over `filename=`). */
export function filenameFromContentDisposition(header: string | null): string | null {
  if (!header) {
    return null;
  }

  const encoded = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim());
    } catch {
      // Malformed encoding: fall through to the plain parameter.
    }
  }

  const plain = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/.exec(header);
  const name = (plain?.[1] ?? plain?.[2])?.trim();
  return name || null;
}

/** Authenticated GET of a binary file (e.g. an invoice PDF), with the usual token refresh. */
export async function requestFile({
  path,
  query,
  auth = true,
  retryOnUnauthorized = true,
}: Omit<RequestOptions<never>, "method" | "body">): Promise<FileDownload> {
  const response = await fetchWithRefresh(path, { method: "GET" }, query, auth, retryOnUnauthorized);

  if (!response.ok) {
    throw await toApiError(response);
  }

  return {
    blob: await response.blob(),
    filename: filenameFromContentDisposition(response.headers.get("content-disposition")),
  };
}

export function collectionData<TItem>(
  response: PaginatedResponse<TItem> | TItem[],
): TItem[] {
  return Array.isArray(response) ? response : response.data;
}

export function asBulkActionResult(
  response: BulkActionResult | null | undefined,
  affectedIds: readonly string[],
): BulkActionResult {
  return response?.affectedIds && response?.skippedIds
    ? response
    : { affectedIds: [...affectedIds], skippedIds: [] };
}

export async function requestCsvExport<TBody>(
  path: string,
  body: TBody,
): Promise<CsvExportResponse> {
  return requestJson<CsvExportResponse, TBody>({
    method: "POST",
    path,
    body,
  });
}

export function shouldUseMockApi() {
  return env.apiMode === "mock";
}
