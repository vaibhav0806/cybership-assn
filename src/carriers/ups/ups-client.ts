import type { UpsConfig } from './ups-config.js';
import type { UpsAuthManager, FetchFn } from './ups-auth.js';
import { UpsErrorResponseSchema } from './schemas/ups-rate.schema.js';
import {
  AuthenticationError,
  CarrierApiError,
  HttpClientError,
  HttpServerError,
  MalformedResponseError,
  NetworkError,
  RateLimitError,
  TimeoutError,
} from '../../types/errors.js';
import type { z } from 'zod';

export class UpsClient {
  constructor(
    private readonly config: UpsConfig,
    private readonly auth: UpsAuthManager,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async request<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
  ): Promise<T> {
    return this.executeRequest(path, body, schema, true);
  }

  private async executeRequest<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
    allowRetry: boolean,
  ): Promise<T> {
    const token = await this.auth.getAccessToken();
    const url = `${this.config.baseUrl}${path}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          transId: crypto.randomUUID(),
          transactionSrc: 'cybership',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error: unknown) {
      const isAbort =
        error instanceof Error && error.name === 'AbortError';
      if (isAbort) {
        throw new TimeoutError(
          `UPS request timed out after ${this.config.timeoutMs}ms`,
          { cause: error, carrierId: 'ups' },
        );
      }
      throw new NetworkError('Failed to reach UPS API', {
        cause: error,
        carrierId: 'ups',
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 401 && allowRetry) {
      this.auth.invalidate();
      return this.executeRequest(path, body, schema, false);
    }

    if (!response.ok) {
      await this.handleErrorResponse(response);
    }

    const json = await response.json();
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new MalformedResponseError('UPS response did not match expected schema', {
        cause: parsed.error,
        carrierId: 'ups',
      });
    }

    return parsed.data;
  }

  private async handleErrorResponse(response: Response): Promise<never> {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    const upsError = UpsErrorResponseSchema.safeParse(body);
    const errorMessage = upsError.success
      ? upsError.data.response.errors.map((e) => e.message).join('; ')
      : `UPS API error (HTTP ${response.status})`;
    const apiErrorCode = upsError.success
      ? upsError.data.response.errors[0].code
      : undefined;

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError(errorMessage, {
        carrierId: 'ups',
        retryAfterMs: retryAfter ? Number(retryAfter) * 1_000 : undefined,
      });
    }

    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError(errorMessage, { carrierId: 'ups' });
    }

    if (response.status >= 500) {
      throw new HttpServerError(errorMessage, response.status, {
        carrierId: 'ups',
      });
    }

    if (response.status >= 400) {
      if (upsError.success) {
        throw new CarrierApiError(errorMessage, {
          carrierId: 'ups',
          apiErrorCode,
        });
      }
      throw new HttpClientError(errorMessage, response.status, {
        carrierId: 'ups',
      });
    }

    throw new HttpClientError(errorMessage, response.status, {
      carrierId: 'ups',
    });
  }
}
