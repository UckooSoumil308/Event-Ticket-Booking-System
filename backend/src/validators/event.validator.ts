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
  imageUrl: z.string().trim().url('imageUrl must be a valid URL').optional(),
});

export const createEventSchema = eventBaseSchema;

export const updateEventSchema = eventBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const optionalPriceSchema = z
  .string()
  .trim()
  .refine((value) => value.length > 0 && !Number.isNaN(Number(value)), {
    message: 'Price must be a valid number',
  })
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value) && value >= 0, {
    message: 'Price must be a non-negative number',
  })
  .optional();

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: dateTimeSchema.optional(),
    endDate: dateTimeSchema.optional(),
    minPrice: optionalPriceSchema,
    maxPrice: optionalPriceSchema,
  })
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate.getTime() <= data.endDate.getTime(),
    {
      message: 'startDate must be less than or equal to endDate',
      path: ['startDate'],
    }
  )
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: 'minPrice must be less than or equal to maxPrice',
      path: ['minPrice'],
    }
  );

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

export const importLiveEventsSchema = z.object({
  keyword: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  category: z.enum(['concert', 'sports', 'theatre', 'conference']).optional(),
  limit: z.number().int().min(1).max(20).default(10),
  defaultSeats: z.number().int().min(10).max(1000).default(150),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ImportLiveEventsInput = z.infer<typeof importLiveEventsSchema>;
