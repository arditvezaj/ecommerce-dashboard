import type { ApiErrorResponse, ValidationIssue } from "@/types/api";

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

export function getErrorMessage(error: unknown) {
  if (isApiError(error)) {
    return error.response.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

export function getErrorRequestId(error: unknown) {
  return isApiError(error) ? error.response.requestId : undefined;
}

export function validationIssuesToMap(issues: readonly ValidationIssue[] | undefined) {
  return (issues ?? []).reduce<Record<string, string>>((accumulator, issue) => {
    accumulator[issue.field] = issue.message;
    return accumulator;
  }, {});
}
