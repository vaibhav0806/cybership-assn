import type { RateRequest, RateQuote } from '../types/rate.js';
import type { CarrierId } from './carrier-adapter.js';
import type { CarrierRegistry } from './carrier-registry.js';
import { RateRequestSchema } from '../schemas/rate.schema.js';
import { ValidationError } from '../types/errors.js';

export interface RateShoppingResult {
  quotes: RateQuote[];
  errors: Array<{ carrierId: CarrierId; error: Error }>;
}

export class RateShoppingService {
  constructor(private readonly registry: CarrierRegistry) {}

  async getRates(carrierId: CarrierId, request: RateRequest): Promise<RateQuote[]> {
    this.validateRequest(request);

    const adapter = this.registry.get(carrierId);
    if (!adapter) {
      throw new ValidationError(`Carrier "${carrierId}" is not registered`, {
        carrierId,
      });
    }

    return adapter.getRates(request);
  }

  async shopRates(request: RateRequest): Promise<RateShoppingResult> {
    this.validateRequest(request);

    const adapters = this.registry.getAll();
    if (adapters.length === 0) {
      throw new ValidationError('No carriers registered');
    }

    const results = await Promise.allSettled(
      adapters.map((adapter) => adapter.getRates(request)),
    );

    const quotes: RateQuote[] = [];
    const errors: Array<{ carrierId: CarrierId; error: Error }> = [];

    results.forEach((result, index) => {
      const adapter = adapters[index];
      if (result.status === 'fulfilled') {
        quotes.push(...result.value);
      } else {
        errors.push({
          carrierId: adapter.carrierId,
          error: result.reason instanceof Error ? result.reason : new Error(String(result.reason)),
        });
      }
    });

    quotes.sort((a, b) => a.totalPrice.amount - b.totalPrice.amount);

    return { quotes, errors };
  }

  private validateRequest(request: RateRequest): void {
    const result = RateRequestSchema.safeParse(request);
    if (!result.success) {
      throw new ValidationError(`Invalid rate request: ${result.error.message}`);
    }
  }
}
