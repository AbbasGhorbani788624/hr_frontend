import "server-only";

export const PROVIDER_ERROR_CODES = [
  "PROVIDER_AUTH_ERROR",
  "PROVIDER_RATE_LIMIT",
  "PROVIDER_TIMEOUT",
  "PROVIDER_UNAVAILABLE",
  "INVALID_MODEL_RESPONSE",
  "INVALID_CONTENT_BLOCKS",
  "REQUEST_ABORTED",
] as const;

export type ProviderErrorCode = (typeof PROVIDER_ERROR_CODES)[number];

export type ProviderUnavailableReason =
  | "missing_credentials"
  | "invalid_model"
  | "network"
  | "provider"
  | "unimplemented";

export class ProviderError extends Error {
  readonly name = "ProviderError";

  constructor(
    message: string,
    readonly code: ProviderErrorCode,
    readonly reason?: ProviderUnavailableReason,
    readonly httpStatus?: number,
    readonly providerMessage?: string
  ) {
    super(message);
  }
}

export function isProviderError(error: unknown): error is ProviderError {
  return error instanceof ProviderError;
}
