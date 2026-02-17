export type CarrierErrorCode =
  | 'AUTHENTICATION_ERROR'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'HTTP_CLIENT_ERROR'
  | 'HTTP_SERVER_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'MALFORMED_RESPONSE_ERROR'
  | 'CARRIER_API_ERROR'
  | 'OPERATION_NOT_SUPPORTED_ERROR'
  | 'CONFIGURATION_ERROR';

export abstract class CarrierError extends Error {
  abstract readonly code: CarrierErrorCode;
  readonly carrierId?: string;

  constructor(message: string, options?: { cause?: unknown; carrierId?: string }) {
    super(message, { cause: options?.cause });
    this.name = this.constructor.name;
    this.carrierId = options?.carrierId;
  }
}

export class AuthenticationError extends CarrierError {
  readonly code = 'AUTHENTICATION_ERROR' as const;
}

export class ValidationError extends CarrierError {
  readonly code = 'VALIDATION_ERROR' as const;
}

export class NetworkError extends CarrierError {
  readonly code = 'NETWORK_ERROR' as const;
}

export class TimeoutError extends CarrierError {
  readonly code = 'TIMEOUT_ERROR' as const;
}

export class HttpClientError extends CarrierError {
  readonly code = 'HTTP_CLIENT_ERROR' as const;
  readonly statusCode: number;

  constructor(
    message: string,
    statusCode: number,
    options?: { cause?: unknown; carrierId?: string },
  ) {
    super(message, options);
    this.statusCode = statusCode;
  }
}

export class HttpServerError extends CarrierError {
  readonly code = 'HTTP_SERVER_ERROR' as const;
  readonly statusCode: number;

  constructor(
    message: string,
    statusCode: number,
    options?: { cause?: unknown; carrierId?: string },
  ) {
    super(message, options);
    this.statusCode = statusCode;
  }
}

export class RateLimitError extends CarrierError {
  readonly code = 'RATE_LIMIT_ERROR' as const;
  readonly retryAfterMs?: number;

  constructor(
    message: string,
    options?: { cause?: unknown; carrierId?: string; retryAfterMs?: number },
  ) {
    super(message, options);
    this.retryAfterMs = options?.retryAfterMs;
  }
}

export class MalformedResponseError extends CarrierError {
  readonly code = 'MALFORMED_RESPONSE_ERROR' as const;
}

export class CarrierApiError extends CarrierError {
  readonly code = 'CARRIER_API_ERROR' as const;
  readonly apiErrorCode?: string;

  constructor(
    message: string,
    options?: { cause?: unknown; carrierId?: string; apiErrorCode?: string },
  ) {
    super(message, options);
    this.apiErrorCode = options?.apiErrorCode;
  }
}

export class OperationNotSupportedError extends CarrierError {
  readonly code = 'OPERATION_NOT_SUPPORTED_ERROR' as const;
}

export class ConfigurationError extends CarrierError {
  readonly code = 'CONFIGURATION_ERROR' as const;
}
