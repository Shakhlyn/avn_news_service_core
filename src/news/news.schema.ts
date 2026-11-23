import { z } from 'zod';

/** GET /news query. `from` and `to` are days of publication (Asia/Dhaka), inclusive. */
export const newsQuerySchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  source: z.string().max(100).default(''),
  topic: z.string().max(100).default(''),
  q: z
    .string()
    .max(200)
    .default('')
    .transform((s) => s.trim()),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type NewsQuery = z.infer<typeof newsQuerySchema>;
