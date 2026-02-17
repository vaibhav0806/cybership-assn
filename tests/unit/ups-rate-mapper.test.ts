import { describe, it, expect } from 'vitest';
import {
  mapRateRequestToUps,
  mapUpsRateResponseToQuotes,
} from '../../src/carriers/ups/ups-rate-mapper.js';
import { TEST_RATE_REQUEST, TEST_PACKAGE, TEST_SHIPPER, TEST_SHIP_TO } from '../helpers/test-data.js';
import type { UpsRateResponseBody } from '../../src/carriers/ups/types/ups-rate.types.js';
import rateShopFixture from '../fixtures/ups-rate-shop-success.json';
import rateSingleFixture from '../fixtures/ups-rate-single-success.json';

describe('mapRateRequestToUps', () => {
  it('should produce a Shop request when no serviceCode is provided', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST);
    expect(result.RateRequest.Request.RequestOption).toBe('Shop');
    expect(result.RateRequest.Shipment.Service).toBeUndefined();
  });

  it('should produce a Rate request when serviceCode is provided', () => {
    const request = { ...TEST_RATE_REQUEST, serviceCode: '03' };
    const result = mapRateRequestToUps(request);
    expect(result.RateRequest.Request.RequestOption).toBe('Rate');
    expect(result.RateRequest.Shipment.Service).toEqual({ Code: '03' });
  });

  it('should map shipper address correctly', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST, 'ABC123');
    const shipper = result.RateRequest.Shipment.Shipper;
    expect(shipper.Name).toBe('Test Shipper');
    expect(shipper.ShipperNumber).toBe('ABC123');
    expect(shipper.Address.AddressLine).toEqual(['123 Main St']);
    expect(shipper.Address.City).toBe('Atlanta');
    expect(shipper.Address.StateProvinceCode).toBe('GA');
    expect(shipper.Address.PostalCode).toBe('30301');
    expect(shipper.Address.CountryCode).toBe('US');
  });

  it('should map multi-line ship-to address', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST);
    const shipTo = result.RateRequest.Shipment.ShipTo;
    expect(shipTo.Address.AddressLine).toEqual(['456 Oak Ave', 'Suite 200']);
  });

  it('should convert weight to string', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST);
    const pkg = result.RateRequest.Shipment.Package[0];
    expect(pkg.PackageWeight.Weight).toBe('5');
    expect(pkg.PackageWeight.UnitOfMeasurement.Code).toBe('LBS');
  });

  it('should convert dimensions to strings', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST);
    const pkg = result.RateRequest.Shipment.Package[0];
    expect(pkg.Dimensions).toBeDefined();
    expect(pkg.Dimensions!.Length).toBe('10');
    expect(pkg.Dimensions!.Width).toBe('8');
    expect(pkg.Dimensions!.Height).toBe('6');
    expect(pkg.Dimensions!.UnitOfMeasurement.Code).toBe('IN');
  });

  it('should omit dimensions when not provided', () => {
    const request = {
      ...TEST_RATE_REQUEST,
      packages: [{ weight: { value: 3, unit: 'LBS' as const } }],
    };
    const result = mapRateRequestToUps(request);
    expect(result.RateRequest.Shipment.Package[0].Dimensions).toBeUndefined();
  });

  it('should default to customer-supplied packaging type', () => {
    const result = mapRateRequestToUps(TEST_RATE_REQUEST);
    expect(result.RateRequest.Shipment.Package[0].PackagingType.Code).toBe('02');
  });
});

describe('mapUpsRateResponseToQuotes', () => {
  it('should map a multi-service shop response', () => {
    const quotes = mapUpsRateResponseToQuotes(rateShopFixture as UpsRateResponseBody);
    expect(quotes).toHaveLength(3);

    const ground = quotes.find((q) => q.serviceCode === '03');
    expect(ground).toBeDefined();
    expect(ground!.serviceName).toBe('UPS Ground');
    expect(ground!.serviceLevel).toBe('GROUND');
    expect(ground!.totalPrice).toEqual({ amount: 12.5, currency: 'USD' });
    expect(ground!.transitDays).toBe(5);
    expect(ground!.guaranteedDelivery).toBe(true);
    expect(ground!.carrierId).toBe('ups');
    expect(ground!.carrierName).toBe('UPS');
  });

  it('should map a single-service response (non-array)', () => {
    const quotes = mapUpsRateResponseToQuotes(rateSingleFixture as UpsRateResponseBody);
    expect(quotes).toHaveLength(1);
    expect(quotes[0].serviceCode).toBe('03');
    expect(quotes[0].totalPrice.amount).toBe(12.5);
  });
});
