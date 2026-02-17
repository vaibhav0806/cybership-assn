import { z } from 'zod';

const UpsRatedPackageSchema = z.object({
  TotalCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }),
});

const UpsRatedShipmentSchema = z.object({
  Service: z.object({
    Code: z.string(),
  }),
  TotalCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }),
  GuaranteedDelivery: z
    .object({
      BusinessDaysInTransit: z.string().optional(),
    })
    .optional(),
  RatedPackage: z.union([UpsRatedPackageSchema, z.array(UpsRatedPackageSchema)]),
});

export const UpsRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: z.object({
        Code: z.string(),
        Description: z.string(),
      }),
    }),
    RatedShipment: z.union([UpsRatedShipmentSchema, z.array(UpsRatedShipmentSchema)]),
  }),
});

const UpsApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
});

export const UpsErrorResponseSchema = z.object({
  response: z.object({
    errors: z.array(UpsApiErrorSchema).min(1),
  }),
});
