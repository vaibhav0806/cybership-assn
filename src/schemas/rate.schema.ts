import { z } from 'zod';
import { AddressSchema, PackageSchema } from './common.schema.js';

export const RateRequestSchema = z.object({
  shipper: AddressSchema,
  shipFrom: AddressSchema,
  shipTo: AddressSchema,
  packages: z.array(PackageSchema).min(1),
  serviceCode: z.string().optional(),
});
