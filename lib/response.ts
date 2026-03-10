/**
 * API response formatting and error handling
 */

import { ApiResponse, PaginatedResponse, PaginationMeta, AppError } from './types';

// ============================================================================
// SUCCESS RESPONSES
// ============================================================================

/**
 * Format successful API response
 */
export function successResponse<T = any>(
  data: T,
  message?: string
): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Format paginated response
 */
export function paginatedResponse<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number
): PaginatedResponse<T> {
  const totalPages = Math.ceil(total / pageSize);

  return {
    success: true,
    data: items,
    meta: {
      total,
      page,
      pageSize,
      totalPages,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Format batch response with results and errors
 */
export function batchResponse<T>(
  results: Array<{ success: boolean; data?: T; error?: string }>
) {
  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  return {
    success: failed === 0,
    data: results,
    meta: {
      timestamp: new Date().toISOString(),
      summary: {
        total: results.length,
        successful,
        failed,
      },
    },
  };
}

// ============================================================================
// ERROR RESPONSES
// ============================================================================

/**
 * Format error response
 */
export function errorResponse(
  error: unknown,
  statusCode: number = 500,
  requestId?: string
): { response: ApiResponse; statusCode: number } {
  let code: string;
  let message: string;
  let details: Record<string, any> | undefined;

  if (typeof error === 'string') {
    code = 'INTERNAL_ERROR';
    message = error;
  } else if (error instanceof AppError) {
    code = error.code;
    message = error.message;
    details = error.details;
    statusCode = error.statusCode;
  } else if (error instanceof Error) {
    code = 'INTERNAL_ERROR';
    message = error.message;
  } else {
    code = 'UNKNOWN_ERROR';
    message = 'An unknown error occurred';
  }

  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
    meta: {
      timestamp: new Date().toISOString(),
      ...(requestId && { requestId }),
    },
  };

  return { response, statusCode };
}

/**
 * Format validation error response
 */
export function validationErrorResponse(
  errors: Record<string, string | string[]>,
  requestId?: string
): { response: ApiResponse; statusCode: number } {
  const response: ApiResponse = {
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: errors,
    },
    meta: {
      timestamp: new Date().toISOString(),
      ...(requestId && { requestId }),
    },
  };

  return { response, statusCode: 400 };
}

// ============================================================================
// STATUS CODES
// ============================================================================

export const HTTP_STATUS = {
  // Success
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,

  // Redirect
  MOVED_PERMANENTLY: 301,
  FOUND: 302,
  NOT_MODIFIED: 304,

  // Client Error
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,

  // Server Error
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
} as const;

// ============================================================================
// ERROR CODES
// ============================================================================

export const ERROR_CODES = {
  // Authentication
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  UNAUTHORIZED: 'UNAUTHORIZED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

  // Resource
  NOT_FOUND: 'NOT_FOUND',
  RESOURCE_ALREADY_EXISTS: 'RESOURCE_ALREADY_EXISTS',
  RESOURCE_IN_USE: 'RESOURCE_IN_USE',

  // Operations
  OPERATION_FAILED: 'OPERATION_FAILED',
  OPERATION_TIMEOUT: 'OPERATION_TIMEOUT',
  OPERATION_CANCELLED: 'OPERATION_CANCELLED',

  // Server
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  RATE_LIMITED: 'RATE_LIMITED',

  // External Services
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  API_ERROR: 'API_ERROR',
  MODEL_ERROR: 'MODEL_ERROR',

  // Sandbox
  SANDBOX_ERROR: 'SANDBOX_ERROR',
  SANDBOX_TIMEOUT: 'SANDBOX_TIMEOUT',
  SANDBOX_OUT_OF_MEMORY: 'SANDBOX_OUT_OF_MEMORY',
} as const;

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

/**
 * Check if response indicates success
 */
export function isSuccess(response: ApiResponse): boolean {
  return response.success === true;
}

/**
 * Check if response indicates error
 */
export function isError(response: ApiResponse): boolean {
  return response.success === false;
}

/**
 * Get error code from response
 */
export function getErrorCode(response: ApiResponse): string | undefined {
  return response.error?.code;
}

/**
 * Get error message from response
 */
export function getErrorMessage(response: ApiResponse): string | undefined {
  return response.error?.message;
}

export default {
  successResponse,
  paginatedResponse,
  batchResponse,
  errorResponse,
  validationErrorResponse,
  HTTP_STATUS,
  ERROR_CODES,
  isSuccess,
  isError,
  getErrorCode,
  getErrorMessage,
};
