import { translate } from "@/i18n/translations";
import { useUiStore } from "@/stores/ui-store";
import type { ApiErrorResponse } from "@/types/api";

export class ApiError extends Error {
  public readonly response: ApiErrorResponse;

  constructor(response: ApiErrorResponse) {
    super(response.message);
    this.name = "ApiError";
    this.response = response;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** The API's stable name for an error, e.g. "auth.twoFactorRequired". */
export function getErrorKey(error: unknown) {
  return isApiError(error) ? error.response.errorKey : undefined;
}

function t(key: string) {
  return translate(useUiStore.getState().locale, key);
}

/**
 * Text to show for an error, in the dashboard language. API errors already
 * arrive translated (the client sends Accept-Language); their issues, if any,
 * say exactly what is wrong, so they are shown instead of the summary.
 * Other errors are raw JavaScript text, so they get a translated fallback.
 */
export function getErrorMessage(error: unknown) {
  if (isApiError(error)) {
    const issues = error.response.issues?.filter(
      (issue): issue is string => typeof issue === "string",
    );
    if (issues?.length) {
      return issues.join("\n");
    }
    return t(error.response.message);
  }

  return t("Something went wrong.");
}

export function getErrorRequestId(error: unknown) {
  return isApiError(error) ? error.response.requestId : undefined;
}

/** Message plus the request ID support needs to trace it, for toasts. */
export function getErrorDescription(error: unknown) {
  const requestId = getErrorRequestId(error);
  const message = getErrorMessage(error);
  return requestId ? `${message} ${t("Request ID")}: ${requestId}` : message;
}
