import { z } from 'zod';

export const AddressSchema = z.object({
  name: z.string().min(1),
  streetLines: z.array(z.string().min(1)).min(1).max(3),
  city: z.string().min(1),
  stateCode: z.string().length(2),
  postalCode: z.string().min(1),
  countryCode: z.string().length(2),
});

export const WeightSchema = z.object({
  value: z.number().positive(),
  unit: z.enum(['LBS', 'KGS']),
});

export const DimensionsSchema = z.object({
  length: z.number().positive(),
  width: z.number().positive(),
  height: z.number().positive(),
  unit: z.enum(['IN', 'CM']),
});

export const PackageSchema = z.object({
  weight: WeightSchema,
  dimensions: DimensionsSchema.optional(),
});
