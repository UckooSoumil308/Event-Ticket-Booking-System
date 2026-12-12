import { apiClient } from './client';
import type { Booking, BookingWithEvent } from './types';

export const bookingsApi = {
  async bookTickets(eventId: string, tickets: number): Promise<Booking> {
    const { data } = await apiClient.post<{ booking: Booking }>(
      `/events/${eventId}/book`,
      { tickets }
    );
    return data.booking;
  },

  async getMyBookings(): Promise<BookingWithEvent[]> {
    const { data } = await apiClient.get<{ bookings: BookingWithEvent[] }>(
      '/bookings/me'
    );
    return data.bookings;
  },

  async cancelBooking(bookingId: string): Promise<Booking> {
    const { data } = await apiClient.post<{ booking: Booking }>(
      `/bookings/${bookingId}/cancel`
    );
    return data.booking;
  },
};
