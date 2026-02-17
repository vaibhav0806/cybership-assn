import { describe, it, expect } from 'vitest';
import { CarrierRegistry } from '../../src/core/carrier-registry.js';
import { RateShoppingService } from '../../src/core/rate-shopping-service.js';
import { UpsAdapter } from '../../src/carriers/ups/ups-adapter.js';
import { createFetchMock, jsonRoute } from '../helpers/fetch-mock.js';
import { TEST_UPS_CONFIG, TEST_RATE_REQUEST } from '../helpers/test-data.js';
import tokenFixture from '../fixtures/ups-oauth-token-success.json';
import rateShopFixture from '../fixtures/ups-rate-shop-success.json';
import { ValidationError } from '../../src/types/errors.js';
import type { CarrierAdapter, CarrierId } from '../../src/core/carrier-adapter.js';
import type { RateRequest, RateQuote } from '../../src/types/rate.js';

describe('RateShoppingService', () => {
  function createService() {
    const mock = createFetchMock({
      routes: [
        jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
        jsonRoute('POST', '/api/rating/', 200, rateShopFixture),
      ],
    });

    const registry = new CarrierRegistry();
    registry.register(new UpsAdapter(TEST_UPS_CONFIG, mock.fetch));

    return { service: new RateShoppingService(registry), mock };
  }

  it('should get rates from a single carrier', async () => {
    const { service } = createService();
    const quotes = await service.getRates('ups', TEST_RATE_REQUEST);

    expect(quotes).toHaveLength(3);
    expect(quotes.every((q) => q.carrierId === 'ups')).toBe(true);
  });

  it('should throw ValidationError for unregistered carrier', async () => {
    const { service } = createService();
    await expect(
      service.getRates('fedex' as CarrierId, TEST_RATE_REQUEST),
    ).rejects.toThrow(ValidationError);
  });

  it('should shop across all carriers and sort by price', async () => {
    const { service } = createService();
    const result = await service.shopRates(TEST_RATE_REQUEST);

    expect(result.quotes.length).toBeGreaterThan(0);
    expect(result.errors).toHaveLength(0);

    // Verify sorted by price ascending
    for (let i = 1; i < result.quotes.length; i++) {
      expect(result.quotes[i].totalPrice.amount).toBeGreaterThanOrEqual(
        result.quotes[i - 1].totalPrice.amount,
      );
    }
  });

  it('should collect errors from failing carriers without blocking others', async () => {
    const mock = createFetchMock({
      routes: [
        jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
        jsonRoute('POST', '/api/rating/', 200, rateShopFixture),
      ],
    });

    const fakeFailingAdapter: CarrierAdapter = {
      carrierId: 'fedex' as CarrierId,
      carrierName: 'FedEx',
      getRates: async () => {
        throw new Error('FedEx API down');
      },
    };

    const registry = new CarrierRegistry();
    registry.register(new UpsAdapter(TEST_UPS_CONFIG, mock.fetch));
    registry.register(fakeFailingAdapter);

    const service = new RateShoppingService(registry);
    const result = await service.shopRates(TEST_RATE_REQUEST);

    // UPS quotes should still succeed
    expect(result.quotes.length).toBeGreaterThan(0);
    expect(result.quotes.every((q) => q.carrierId === 'ups')).toBe(true);

    // FedEx error should be captured
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].carrierId).toBe('fedex');
    expect(result.errors[0].error.message).toBe('FedEx API down');
  });

  it('should validate the rate request before calling carriers', async () => {
    const { service } = createService();
    const badRequest = { ...TEST_RATE_REQUEST, packages: [] };

    await expect(service.getRates('ups', badRequest)).rejects.toThrow(ValidationError);
    await expect(service.shopRates(badRequest)).rejects.toThrow(ValidationError);
  });
});
