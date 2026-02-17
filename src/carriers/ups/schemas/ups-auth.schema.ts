import { z } from 'zod';

export const UpsTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string(),
  issued_at: z.string(),
  expires_in: z.string(),
  status: z.string(),
});
