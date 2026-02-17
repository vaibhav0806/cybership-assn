export interface Address {
  name: string;
  streetLines: string[];
  city: string;
  stateCode: string;
  postalCode: string;
  countryCode: string;
}

export type WeightUnit = 'LBS' | 'KGS';

export interface Weight {
  value: number;
  unit: WeightUnit;
}

export type DimensionUnit = 'IN' | 'CM';

export interface Dimensions {
  length: number;
  width: number;
  height: number;
  unit: DimensionUnit;
}

export interface Package {
  weight: Weight;
  dimensions?: Dimensions;
}

export type CurrencyCode = 'USD' | 'CAD' | 'EUR' | 'GBP';

export interface Money {
  amount: number;
  currency: CurrencyCode;
}

export type ServiceLevel =
  | 'GROUND'
  | 'EXPRESS'
  | 'EXPRESS_PLUS'
  | 'EXPEDITED'
  | 'STANDARD'
  | 'SAVER'
  | 'NEXT_DAY_AIR'
  | 'NEXT_DAY_AIR_EARLY'
  | 'NEXT_DAY_AIR_SAVER'
  | 'SECOND_DAY_AIR'
  | 'SECOND_DAY_AIR_AM'
  | 'THREE_DAY_SELECT';
