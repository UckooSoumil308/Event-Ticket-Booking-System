export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'QUICKETS Event Ticket Booking API',
    version: '1.0.0',
    description:
      'RESTful API for Event Ticket Booking System with JWT authentication, Admin event management, SerpApi live event import, search filtering, and atomic ticket booking/cancellation.',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service health check' },
    { name: 'Auth', description: 'User registration, login, and profile' },
    { name: 'Events', description: 'Upcoming events, search, and admin management' },
    { name: 'Bookings', description: 'Ticket booking, history, and cancellation' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          message: { type: 'string', example: 'Validation failed' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Alex Rivera' },
          email: { type: 'string', example: 'alex@example.com' },
          role: { type: 'string', enum: ['user', 'admin'] },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          eventCode: { type: 'string', example: 'CONC-2026-01' },
          name: { type: 'string', example: 'Midnight Echoes World Tour' },
          venue: { type: 'string', example: 'Grand Arena' },
          category: { type: 'string', example: 'concert' },
          dateTime: { type: 'string', format: 'date-time' },
          ticketPrice: { type: 'number', example: 150 },
          seatsAvailable: { type: 'integer', example: 120 },
          imageUrl: { type: 'string', nullable: true },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          user: { type: 'string' },
          event: { type: 'string' },
          tickets: { type: 'integer', example: 2 },
          totalPrice: { type: 'number', example: 300 },
          bookedAt: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        responses: {
          '200': { description: 'Service is healthy' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Alex Rivera' },
                  email: { type: 'string', format: 'email', example: 'alex@example.com' },
                  password: { type: 'string', minLength: 6, example: 'Secret123!' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User registered with JWT token' },
          '400': { description: 'Validation error' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'admin@quickets.com' },
                  password: { type: 'string', example: 'Admin@12345' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated user and JWT token' },
          '400': { description: 'Validation error' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Current user profile' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary: 'List all upcoming events sorted chronologically',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Upcoming events list' },
          '401': { description: 'Unauthorized' },
        },
      },
      post: {
        tags: ['Events'],
        summary: 'Create a new event (Admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'eventCode',
                  'name',
                  'venue',
                  'category',
                  'dateTime',
                  'ticketPrice',
                  'seatsAvailable',
                ],
                properties: {
                  eventCode: { type: 'string', example: 'CONC-2026-01' },
                  name: { type: 'string', example: 'Midnight Echoes Tour' },
                  venue: { type: 'string', example: 'Grand Arena' },
                  category: { type: 'string', example: 'concert' },
                  dateTime: { type: 'string', format: 'date-time' },
                  ticketPrice: { type: 'number', minimum: 0, example: 150 },
                  seatsAvailable: { type: 'integer', minimum: 0, example: 200 },
                  imageUrl: { type: 'string', format: 'uri' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Event created' },
          '400': { description: 'Validation error' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin access required' },
          '409': { description: 'Duplicate eventCode' },
        },
      },
    },
    '/api/events/search': {
      get: {
        tags: ['Events'],
        summary: 'Search upcoming events by name, venue, category, date, and price range',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'venue', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
        ],
        responses: {
          '200': { description: 'Matching events' },
          '400': { description: 'Invalid query filters' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/events/import-live': {
      post: {
        tags: ['Events'],
        summary: 'Import live upcoming events from SerpApi Google Events (Admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  keyword: { type: 'string', example: 'rock' },
                  city: { type: 'string', example: 'Hyderabad' },
                  category: {
                    type: 'string',
                    enum: ['concert', 'sports', 'theatre', 'conference'],
                  },
                  limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
                  defaultSeats: { type: 'integer', minimum: 10, maximum: 1000, default: 150 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Live events imported idempotently' },
          '400': { description: 'Invalid parameters' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin access required' },
          '502': { description: 'Upstream SerpApi error' },
          '503': { description: 'SerpApi key not configured' },
        },
      },
    },
    '/api/events/{id}': {
      put: {
        tags: ['Events'],
        summary: 'Update an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Event' },
            },
          },
        },
        responses: {
          '200': { description: 'Event updated' },
          '400': { description: 'Invalid ID or payload' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin access required' },
          '404': { description: 'Event not found' },
          '409': { description: 'Duplicate eventCode' },
        },
      },
      delete: {
        tags: ['Events'],
        summary: 'Delete an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '200': { description: 'Event deleted' },
          '400': { description: 'Invalid ID' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin access required' },
          '404': { description: 'Event not found' },
        },
      },
    },
    '/api/events/{id}/add-seats': {
      post: {
        tags: ['Events'],
        summary: 'Atomically add available seats to an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['seats'],
                properties: {
                  seats: { type: 'integer', minimum: 1, example: 50 },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Seats added atomically' },
          '400': { description: 'Invalid ID or seat count' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin access required' },
          '404': { description: 'Event not found' },
        },
      },
    },
    '/api/events/{id}/book': {
      post: {
        tags: ['Bookings'],
        summary: 'Book tickets for an upcoming event',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tickets'],
                properties: {
                  tickets: { type: 'integer', minimum: 1, example: 2 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Booking confirmed' },
          '400': { description: 'Insufficient seats, past event, or invalid payload' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Event not found' },
        },
      },
    },
    '/api/bookings/me': {
      get: {
        tags: ['Bookings'],
        summary: "Get the authenticated user's booking history",
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'List of user bookings sorted newest first' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/bookings/{id}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a confirmed booking before event start and restore seats',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '200': { description: 'Booking cancelled and seats restored' },
          '400': { description: 'Already cancelled or event already started' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Only the booking owner can cancel' },
          '404': { description: 'Booking not found' },
        },
      },
    },
  },
};
