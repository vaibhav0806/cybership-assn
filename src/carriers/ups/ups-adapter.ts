import type { CarrierAdapter, CarrierId } from '../../core/carrier-adapter.js';
import type { RateRequest, RateQuote } from '../../types/rate.js';
import type { UpsConfig } from './ups-config.js';
import type { FetchFn } from './ups-auth.js';
import { UpsAuthManager } from './ups-auth.js';
import { UpsClient } from './ups-client.js';
import { mapRateRequestToUps, mapUpsRateResponseToQuotes } from './ups-rate-mapper.js';
import { UpsRateResponseSchema } from './schemas/ups-rate.schema.js';

export class UpsAdapter implements CarrierAdapter {
  readonly carrierId: CarrierId = 'ups';
  readonly carrierName = 'UPS';

  private readonly client: UpsClient;
  private readonly accountNumber?: string;

  constructor(config: UpsConfig, fetchFn?: FetchFn) {
    const auth = new UpsAuthManager(config, fetchFn);
    this.client = new UpsClient(config, auth, fetchFn);
    this.accountNumber = config.accountNumber;
  }

  async getRates(request: RateRequest): Promise<RateQuote[]> {
    const upsRequest = mapRateRequestToUps(request, this.accountNumber);
    const version = 'v2403';
    const requestOption = request.serviceCode ? 'Rate' : 'Shop';
    const path = `/api/rating/${version}/${requestOption}`;

    const response = await this.client.request(path, upsRequest, UpsRateResponseSchema);
    return mapUpsRateResponseToQuotes(response);
  }
}
