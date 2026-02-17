import type { RateRequest, RateQuote } from '../../src/types/rate.js';
import type { Address, Package } from '../../src/types/common.js';
import type { UpsConfig } from '../../src/carriers/ups/ups-config.js';

export const TEST_SHIPPER: Address = {
  name: 'Test Shipper',
  streetLines: ['123 Main St'],
  city: 'Atlanta',
  stateCode: 'GA',
  postalCode: '30301',
  countryCode: 'US',
};

export const TEST_SHIP_TO: Address = {
  name: 'Test Recipient',
  streetLines: ['456 Oak Ave', 'Suite 200'],
  city: 'New York',
  stateCode: 'NY',
  postalCode: '10001',
  countryCode: 'US',
};

export const TEST_PACKAGE: Package = {
  weight: { value: 5.0, unit: 'LBS' },
  dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
};

export const TEST_RATE_REQUEST: RateRequest = {
  shipper: TEST_SHIPPER,
  shipFrom: TEST_SHIPPER,
  shipTo: TEST_SHIP_TO,
  packages: [TEST_PACKAGE],
};

export const TEST_UPS_CONFIG: UpsConfig = {
  clientId: 'test-client-id',
  clientSecret: 'test-client-secret',
  baseUrl: 'https://api.ups.test',
  accountNumber: 'ABC123',
  timeoutMs: 5000,
};
