export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: string;
  user: string;
  event: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent {
  id: string;
  user: string;
  event: Event | null;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface SearchEventsParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  imageUrl?: string;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface ImportLiveEventsParams {
  keyword?: string;
  city?: string;
  category?: 'concert' | 'sports' | 'theatre' | 'conference';
  limit?: number;
  defaultSeats?: number;
}

export interface ImportLiveEventsResult {
  importedCount: number;
  skippedCount: number;
  events: Event[];
}

export interface ApiValidationIssue {
  path: string;
  message: string;
}

export interface ApiError {
  status: 'error';
  message: string;
  errors?: ApiValidationIssue[];
}
