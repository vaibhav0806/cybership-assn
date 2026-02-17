import type { Address, CurrencyCode, Package } from '../../types/common.js';
import type { RateRequest, RateQuote } from '../../types/rate.js';
import type {
  UpsRateRequestBody,
  UpsAddress,
  UpsShipperAddress,
  UpsPackage,
  UpsRateResponseBody,
  UpsRatedShipment,
} from './types/ups-rate.types.js';
import { UPS_SERVICE_CODES } from './types/ups-common.types.js';

export function mapRateRequestToUps(
  request: RateRequest,
  accountNumber?: string,
): UpsRateRequestBody {
  const isShop = !request.serviceCode;

  const shipment: UpsRateRequestBody['RateRequest']['Shipment'] = {
    Shipper: mapShipperAddress(request.shipper, accountNumber),
    ShipTo: mapAddress(request.shipTo),
    ShipFrom: mapAddress(request.shipFrom),
    Package: request.packages.map(mapPackage),
  };

  if (!isShop && request.serviceCode) {
    shipment.Service = { Code: request.serviceCode };
  }

  return {
    RateRequest: {
      Request: {
        RequestOption: isShop ? 'Shop' : 'Rate',
      },
      Shipment: shipment,
    },
  };
}

export function mapUpsRateResponseToQuotes(response: UpsRateResponseBody): RateQuote[] {
  const shipments = normalizeArray(response.RateResponse.RatedShipment);

  return shipments.map((shipment): RateQuote => {
    const serviceInfo = UPS_SERVICE_CODES[shipment.Service.Code];
    const transitDays = shipment.GuaranteedDelivery?.BusinessDaysInTransit
      ? Number(shipment.GuaranteedDelivery.BusinessDaysInTransit)
      : undefined;

    return {
      carrierId: 'ups',
      carrierName: 'UPS',
      serviceCode: shipment.Service.Code,
      serviceName: serviceInfo?.name ?? `UPS Service ${shipment.Service.Code}`,
      serviceLevel: serviceInfo?.level ?? 'STANDARD',
      totalPrice: {
        amount: Number(shipment.TotalCharges.MonetaryValue),
        currency: shipment.TotalCharges.CurrencyCode as CurrencyCode,
      },
      transitDays,
      guaranteedDelivery: transitDays !== undefined,
    };
  });
}

function mapShipperAddress(address: Address, accountNumber?: string): UpsShipperAddress {
  return {
    Name: address.name,
    ...(accountNumber ? { ShipperNumber: accountNumber } : {}),
    Address: {
      AddressLine: address.streetLines,
      City: address.city,
      StateProvinceCode: address.stateCode,
      PostalCode: address.postalCode,
      CountryCode: address.countryCode,
    },
  };
}

function mapAddress(address: Address): UpsAddress {
  return {
    Name: address.name,
    Address: {
      AddressLine: address.streetLines,
      City: address.city,
      StateProvinceCode: address.stateCode,
      PostalCode: address.postalCode,
      CountryCode: address.countryCode,
    },
  };
}

function mapPackage(pkg: Package): UpsPackage {
  const result: UpsPackage = {
    PackagingType: { Code: '02' },
    PackageWeight: {
      UnitOfMeasurement: { Code: pkg.weight.unit },
      Weight: String(pkg.weight.value),
    },
  };

  if (pkg.dimensions) {
    result.Dimensions = {
      UnitOfMeasurement: { Code: pkg.dimensions.unit },
      Length: String(pkg.dimensions.length),
      Width: String(pkg.dimensions.width),
      Height: String(pkg.dimensions.height),
    };
  }

  return result;
}

function normalizeArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}
