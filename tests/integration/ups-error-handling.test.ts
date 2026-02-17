import { describe, it, expect } from 'vitest';
import { UpsAdapter } from '../../src/carriers/ups/ups-adapter.js';
import { createFetchMock, jsonRoute } from '../helpers/fetch-mock.js';
import { TEST_UPS_CONFIG, TEST_RATE_REQUEST } from '../helpers/test-data.js';
import tokenFixture from '../fixtures/ups-oauth-token-success.json';
import errorInvalidFixture from '../fixtures/ups-rate-error-invalid.json';
import errorAuthFixture from '../fixtures/ups-rate-error-auth.json';
import {
  CarrierApiError,
  AuthenticationError,
  RateLimitError,
  HttpServerError,
  TimeoutError,
  NetworkError,
} from '../../src/types/errors.js';

function createAdapterWithError(status: number, body: unknown, headers?: Record<string, string>) {
  const mock = createFetchMock({
    routes: [
      jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
      jsonRoute('POST', '/api/rating/', status, body, { headers }),
    ],
  });
  return new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);
}

describe('UPS Error Handling (integration)', () => {
  it('should throw CarrierApiError for 400 with UPS error body', async () => {
    const adapter = createAdapterWithError(400, errorInvalidFixture);

    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(CarrierApiError);

    try {
      await adapter.getRates(TEST_RATE_REQUEST);
    } catch (err) {
      const e = err as CarrierApiError;
      expect(e.code).toBe('CARRIER_API_ERROR');
      expect(e.apiErrorCode).toBe('111210');
      expect(e.carrierId).toBe('ups');
      expect(e.message).toContain('unavailable between the selected locations');
    }
  });

  it('should throw AuthenticationError for 401 after retry', async () => {
    // Both the token endpoint succeeds but rate endpoint always returns 401
    // After one retry (re-auth + retry request), it should fail
    let tokenCalls = 0;
    const mock = createFetchMock({
      routes: [
        {
          method: 'POST',
          urlPattern: '/security/v1/oauth/token',
          handler: () => {
            tokenCalls++;
            return { status: 200, body: tokenFixture };
          },
        },
        jsonRoute('POST', '/api/rating/', 401, errorAuthFixture),
      ],
    });

    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);
    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(AuthenticationError);

    // Should have called token endpoint twice (initial + retry after 401)
    expect(tokenCalls).toBe(2);
  });

  it('should throw RateLimitError for 429', async () => {
    const adapter = createAdapterWithError(429, { error: 'Too many requests' }, {
      'Retry-After': '30',
    });

    try {
      await adapter.getRates(TEST_RATE_REQUEST);
      expect.fail('Should have thrown');
    } catch (err) {
      const e = err as RateLimitError;
      expect(e).toBeInstanceOf(RateLimitError);
      expect(e.code).toBe('RATE_LIMIT_ERROR');
      expect(e.retryAfterMs).toBe(30_000);
    }
  });

  it('should throw HttpServerError for 500', async () => {
    const adapter = createAdapterWithError(500, { error: 'Internal Server Error' });

    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(HttpServerError);

    try {
      await adapter.getRates(TEST_RATE_REQUEST);
    } catch (err) {
      const e = err as HttpServerError;
      expect(e.statusCode).toBe(500);
      expect(e.carrierId).toBe('ups');
    }
  });

  it('should throw HttpServerError for 503', async () => {
    const adapter = createAdapterWithError(503, { error: 'Service Unavailable' });
    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(HttpServerError);
  });

  it('should throw TimeoutError when request exceeds timeout', async () => {
    const config = { ...TEST_UPS_CONFIG, timeoutMs: 50 };
    const mock = createFetchMock({
      routes: [
        jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
        jsonRoute('POST', '/api/rating/', 200, {}, { delay: 200 }),
      ],
    });

    const adapter = new UpsAdapter(config, mock.fetch);
    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(TimeoutError);
  });

  it('should throw NetworkError when fetch fails completely', async () => {
    const mock = createFetchMock({
      routes: [
        jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
        {
          method: 'POST',
          urlPattern: '/api/rating/',
          handler: () => {
            throw new Error('ECONNREFUSED');
          },
        },
      ],
    });

    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);
    await expect(adapter.getRates(TEST_RATE_REQUEST)).rejects.toThrow(NetworkError);
  });

  it('should preserve error code discriminants for switch handling', async () => {
    const adapter = createAdapterWithError(400, errorInvalidFixture);

    try {
      await adapter.getRates(TEST_RATE_REQUEST);
    } catch (err) {
      const e = err as CarrierApiError;
      switch (e.code) {
        case 'CARRIER_API_ERROR':
          expect(e.apiErrorCode).toBe('111210');
          break;
        default:
          expect.fail(`Unexpected error code: ${e.code}`);
      }
    }
  });
});
