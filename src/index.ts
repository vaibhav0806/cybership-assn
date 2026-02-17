// Domain types
export type { Address, Package, Weight, Dimensions, Money, ServiceLevel, WeightUnit, DimensionUnit, CurrencyCode } from './types/common.js';
export type { RateRequest, RateQuote } from './types/rate.js';

// Errors
export {
  CarrierError,
  AuthenticationError,
  ValidationError,
  NetworkError,
  TimeoutError,
  HttpClientError,
  HttpServerError,
  RateLimitError,
  MalformedResponseError,
  CarrierApiError,
  OperationNotSupportedError,
  ConfigurationError,
} from './types/errors.js';
export type { CarrierErrorCode } from './types/errors.js';

// Core
export type { CarrierAdapter, CarrierId } from './core/carrier-adapter.js';
export { CarrierRegistry } from './core/carrier-registry.js';
export { RateShoppingService } from './core/rate-shopping-service.js';
export type { RateShoppingResult } from './core/rate-shopping-service.js';

// Carriers
export { UpsAdapter } from './carriers/ups/ups-adapter.js';

// Config
export { loadConfig } from './config.js';
export type { AppConfig } from './config.js';

// Schemas
export { RateRequestSchema } from './schemas/rate.schema.js';
export { AddressSchema, PackageSchema, WeightSchema, DimensionsSchema } from './schemas/common.schema.js';

// Factory
import { CarrierRegistry } from './core/carrier-registry.js';
import { RateShoppingService } from './core/rate-shopping-service.js';
import { UpsAdapter } from './carriers/ups/ups-adapter.js';
import { loadConfig } from './config.js';
import type { FetchFn } from './carriers/ups/ups-auth.js';

export function createRateShoppingService(
  env?: Record<string, string | undefined>,
  fetchFn?: FetchFn,
): RateShoppingService {
  const config = loadConfig(env);
  const registry = new CarrierRegistry();

  if (config.ups) {
    registry.register(new UpsAdapter(config.ups, fetchFn));
  }

  return new RateShoppingService(registry);
}
