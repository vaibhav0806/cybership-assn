import { describe, it, expect } from 'vitest';
import { UpsAdapter } from '../../src/carriers/ups/ups-adapter.js';
import { createFetchMock, jsonRoute } from '../helpers/fetch-mock.js';
import { TEST_UPS_CONFIG, TEST_RATE_REQUEST } from '../helpers/test-data.js';
import tokenFixture from '../fixtures/ups-oauth-token-success.json';
import rateShopFixture from '../fixtures/ups-rate-shop-success.json';
import rateSingleFixture from '../fixtures/ups-rate-single-success.json';

function createMockWithRates(rateFixture: unknown) {
  return createFetchMock({
    routes: [
      jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture),
      jsonRoute('POST', '/api/rating/', 200, rateFixture),
    ],
  });
}

describe('UPS Rate Shopping (integration)', () => {
  it('should return multiple quotes for a shop request', async () => {
    const mock = createMockWithRates(rateShopFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    const quotes = await adapter.getRates(TEST_RATE_REQUEST);

    expect(quotes).toHaveLength(3);
    expect(quotes[0].carrierId).toBe('ups');
  });

  it('should return a single quote for a rate request', async () => {
    const mock = createMockWithRates(rateSingleFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    const quotes = await adapter.getRates({ ...TEST_RATE_REQUEST, serviceCode: '03' });

    expect(quotes).toHaveLength(1);
    expect(quotes[0].serviceCode).toBe('03');
    expect(quotes[0].totalPrice.amount).toBe(12.5);
    expect(quotes[0].totalPrice.currency).toBe('USD');
  });

  it('should call the Shop endpoint when no serviceCode', async () => {
    const mock = createMockWithRates(rateShopFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    await adapter.getRates(TEST_RATE_REQUEST);

    const rateCall = mock.calls.find((c) => c.url.includes('/api/rating/'));
    expect(rateCall).toBeDefined();
    expect(rateCall!.url).toContain('/Shop');
  });

  it('should call the Rate endpoint when serviceCode is set', async () => {
    const mock = createMockWithRates(rateSingleFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    await adapter.getRates({ ...TEST_RATE_REQUEST, serviceCode: '03' });

    const rateCall = mock.calls.find((c) => c.url.includes('/api/rating/'));
    expect(rateCall).toBeDefined();
    expect(rateCall!.url).toContain('/Rate');
  });

  it('should include Bearer token in rate request', async () => {
    const mock = createMockWithRates(rateShopFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    await adapter.getRates(TEST_RATE_REQUEST);

    const rateCall = mock.calls.find((c) => c.url.includes('/api/rating/'));
    const authHeader = (rateCall!.init!.headers as Record<string, string>)['Authorization'];
    expect(authHeader).toBe(`Bearer ${tokenFixture.access_token}`);
  });

  it('should map service levels correctly', async () => {
    const mock = createMockWithRates(rateShopFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    const quotes = await adapter.getRates(TEST_RATE_REQUEST);

    const ground = quotes.find((q) => q.serviceCode === '03')!;
    const secondDay = quotes.find((q) => q.serviceCode === '02')!;
    const nextDay = quotes.find((q) => q.serviceCode === '01')!;

    expect(ground.serviceLevel).toBe('GROUND');
    expect(secondDay.serviceLevel).toBe('SECOND_DAY_AIR');
    expect(nextDay.serviceLevel).toBe('NEXT_DAY_AIR');
  });

  it('should set transit days and guaranteed delivery', async () => {
    const mock = createMockWithRates(rateShopFixture);
    const adapter = new UpsAdapter(TEST_UPS_CONFIG, mock.fetch);

    const quotes = await adapter.getRates(TEST_RATE_REQUEST);

    const ground = quotes.find((q) => q.serviceCode === '03')!;
    expect(ground.transitDays).toBe(5);
    expect(ground.guaranteedDelivery).toBe(true);
  });
});
