export interface UpsRateRequestBody {
  RateRequest: {
    Request: {
      RequestOption: 'Rate' | 'Shop';
    };
    Shipment: {
      Shipper: UpsShipperAddress;
      ShipTo: UpsAddress;
      ShipFrom: UpsAddress;
      Service?: {
        Code: string;
      };
      Package: UpsPackage[];
    };
  };
}

export interface UpsShipperAddress {
  Name: string;
  ShipperNumber?: string;
  Address: {
    AddressLine: string[];
    City: string;
    StateProvinceCode: string;
    PostalCode: string;
    CountryCode: string;
  };
}

export interface UpsAddress {
  Name: string;
  Address: {
    AddressLine: string[];
    City: string;
    StateProvinceCode: string;
    PostalCode: string;
    CountryCode: string;
  };
}

export interface UpsPackage {
  PackagingType: {
    Code: string;
  };
  PackageWeight: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
  Dimensions?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
}

export interface UpsRateResponseBody {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
    };
    RatedShipment: UpsRatedShipment | UpsRatedShipment[];
  };
}

export interface UpsRatedShipment {
  Service: {
    Code: string;
  };
  TotalCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  GuaranteedDelivery?: {
    BusinessDaysInTransit?: string;
  };
  RatedPackage: UpsRatedPackage | UpsRatedPackage[];
}

export interface UpsRatedPackage {
  TotalCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
}
