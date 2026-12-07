import { isAxiosError, type AxiosError } from 'axios';

export type ApiErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION'
  | 'SERVER'
  | 'CONFIGURATION'
  | 'UNKNOWN';

export type ApiError = {
  code: ApiErrorCode;
  userMessageKey:
    | 'network'
    | 'timeout'
    | 'unauthorized'
    | 'forbidden'
    | 'notFound'
    | 'conflict'
    | 'validation'
    | 'server'
    | 'configuration'
    | 'unknown';
  fieldErrors: Record<string, string>;
};

function fieldErrorsFromAxios(error: AxiosError): Record<string, string> {
  const data = error.response?.data;
  if (!data || typeof data !== 'object') return {};
  const candidate = 'fieldErrors' in data ? data.fieldErrors : 'errors' in data ? data.errors : null;
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return {};

  return Object.fromEntries(
    Object.entries(candidate).flatMap(([field, message]) =>
      typeof message === 'string'
        ? [[field, message]]
        : Array.isArray(message) && typeof message[0] === 'string'
          ? [[field, message[0]]]
          : [],
    ),
  );
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof Error && error.name === 'ApiConfigurationError') {
    return { code: 'CONFIGURATION', userMessageKey: 'configuration', fieldErrors: {} };
  }
  if (!isAxiosError(error)) {
    return { code: 'UNKNOWN', userMessageKey: 'unknown', fieldErrors: {} };
  }
  if (error.code === 'ERR_NETWORK') {
    return { code: 'NETWORK', userMessageKey: 'network', fieldErrors: {} };
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return { code: 'TIMEOUT', userMessageKey: 'timeout', fieldErrors: {} };
  }

  switch (error.response?.status) {
    case 401:
      return { code: 'UNAUTHORIZED', userMessageKey: 'unauthorized', fieldErrors: {} };
    case 403:
      return { code: 'FORBIDDEN', userMessageKey: 'forbidden', fieldErrors: {} };
    case 404:
      return { code: 'NOT_FOUND', userMessageKey: 'notFound', fieldErrors: {} };
    case 409:
      return { code: 'CONFLICT', userMessageKey: 'conflict', fieldErrors: {} };
    case 422:
      return {
        code: 'VALIDATION',
        userMessageKey: 'validation',
        fieldErrors: fieldErrorsFromAxios(error),
      };
    case 500:
    case 502:
    case 503:
    case 504:
      return { code: 'SERVER', userMessageKey: 'server', fieldErrors: {} };
    default:
      return { code: 'UNKNOWN', userMessageKey: 'unknown', fieldErrors: {} };
  }
}
