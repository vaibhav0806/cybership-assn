import { describe, it, expect } from 'vitest';
import { AddressSchema, PackageSchema, WeightSchema, DimensionsSchema } from '../../src/schemas/common.schema.js';
import { RateRequestSchema } from '../../src/schemas/rate.schema.js';
import { TEST_RATE_REQUEST, TEST_SHIPPER, TEST_PACKAGE } from '../helpers/test-data.js';

describe('AddressSchema', () => {
  it('should accept a valid address', () => {
    const result = AddressSchema.safeParse(TEST_SHIPPER);
    expect(result.success).toBe(true);
  });

  it('should reject an address with empty name', () => {
    const result = AddressSchema.safeParse({ ...TEST_SHIPPER, name: '' });
    expect(result.success).toBe(false);
  });

  it('should reject an address with invalid stateCode length', () => {
    const result = AddressSchema.safeParse({ ...TEST_SHIPPER, stateCode: 'Georgia' });
    expect(result.success).toBe(false);
  });
});

describe('PackageSchema', () => {
  it('should accept a valid package with dimensions', () => {
    const result = PackageSchema.safeParse(TEST_PACKAGE);
    expect(result.success).toBe(true);
  });

  it('should accept a package without dimensions', () => {
    const result = PackageSchema.safeParse({ weight: { value: 5, unit: 'LBS' } });
    expect(result.success).toBe(true);
  });

  it('should reject a package with zero weight', () => {
    const result = PackageSchema.safeParse({ weight: { value: 0, unit: 'LBS' } });
    expect(result.success).toBe(false);
  });
});

describe('RateRequestSchema', () => {
  it('should accept a valid rate request', () => {
    const result = RateRequestSchema.safeParse(TEST_RATE_REQUEST);
    expect(result.success).toBe(true);
  });

  it('should reject a rate request with no packages', () => {
    const result = RateRequestSchema.safeParse({ ...TEST_RATE_REQUEST, packages: [] });
    expect(result.success).toBe(false);
  });

  it('should accept a rate request with optional serviceCode', () => {
    const result = RateRequestSchema.safeParse({ ...TEST_RATE_REQUEST, serviceCode: '03' });
    expect(result.success).toBe(true);
  });
});
