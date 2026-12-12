import { z } from 'zod';

export const createBookingSchema = z.object({
  tickets: z
    .number()
    .int('Tickets must be a whole number')
    .min(1, 'Must book at least 1 ticket'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
