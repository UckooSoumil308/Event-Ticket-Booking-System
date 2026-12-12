import { z } from 'zod';

const dateTimeSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'dateTime must be a valid ISO date string',
  })
  .transform((value) => new Date(value));

const eventBaseSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(1, 'eventCode is required')
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1, 'name is required'),
  venue: z.string().trim().min(1, 'venue is required'),
  category: z.string().trim().min(1, 'category is required'),
  dateTime: dateTimeSchema,
  ticketPrice: z.number().min(0, 'ticketPrice must be >= 0'),
  seatsAvailable: z
    .number()
    .int('seatsAvailable must be an integer')
    .min(0, 'seatsAvailable must be >= 0'),
});

export const createEventSchema = eventBaseSchema;

export const updateEventSchema = eventBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
