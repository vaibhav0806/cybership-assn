import type { Address, Money, Package, ServiceLevel } from './common.js';

export interface RateRequest {
  shipper: Address;
  shipFrom: Address;
  shipTo: Address;
  packages: Package[];
  serviceCode?: string;
}

export interface RateQuote {
  carrierId: string;
  carrierName: string;
  serviceCode: string;
  serviceName: string;
  serviceLevel: ServiceLevel;
  totalPrice: Money;
  transitDays?: number;
  guaranteedDelivery: boolean;
}
