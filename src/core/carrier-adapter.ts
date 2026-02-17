import type { RateRequest } from '../types/rate.js';
import type { RateQuote } from '../types/rate.js';

export type CarrierId = 'ups' | 'fedex' | 'usps' | 'dhl';

export interface CarrierAdapter {
  readonly carrierId: CarrierId;
  readonly carrierName: string;
  getRates(request: RateRequest): Promise<RateQuote[]>;
}
