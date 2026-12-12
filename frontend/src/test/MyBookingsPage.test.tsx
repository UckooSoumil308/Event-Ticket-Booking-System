import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../api/bookings.api';
import type { BookingWithEvent } from '../api/types';
import { MyBookingsPage } from '../pages/MyBookingsPage';

vi.mock('../api/bookings.api', () => ({
  bookingsApi: {
    bookTickets: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const mockBookings: BookingWithEvent[] = [
  {
    id: 'bk-upcoming-confirmed',
    user: 'u1',
    tickets: 2,
    totalPrice: 300,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'ev-1',
      eventCode: 'EVT-UP-1',
      name: 'Upcoming Rock Show',
      venue: 'City Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 150,
      seatsAvailable: 50,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
  {
    id: 'bk-already-cancelled',
    user: 'u1',
    tickets: 1,
    totalPrice: 200,
    bookedAt: new Date().toISOString(),
    status: 'cancelled',
    event: {
      id: 'ev-2',
      eventCode: 'EVT-CAN-2',
      name: 'Cancelled Jazz Night',
      venue: 'Jazz Hall',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 200,
      seatsAvailable: 20,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
  {
    id: 'bk-past-confirmed',
    user: 'u1',
    tickets: 3,
    totalPrice: 450,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'ev-3',
      eventCode: 'EVT-PAST-3',
      name: 'Past Tech Summit',
      venue: 'Expo Hall',
      category: 'conference',
      dateTime: pastDate,
      ticketPrice: 150,
      seatsAvailable: 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
];

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue(mockBookings);
  });

  it('renders bookings with details and shows Cancel ONLY for upcoming confirmed passes', async () => {
    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Upcoming Rock Show')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Past Tech Summit')).toBeInTheDocument();

    expect(screen.getByText('$300')).toBeInTheDocument();
    expect(screen.getByText('$200')).toBeInTheDocument();
    expect(screen.getByText('$450')).toBeInTheDocument();

    // Only the single upcoming confirmed booking should expose Cancel Booking
    const cancelButtons = screen.getAllByRole('button', {
      name: /cancel booking/i,
    });
    expect(cancelButtons).toHaveLength(1);

    const upcomingCard = screen
      .getByText('Upcoming Rock Show')
      .closest('article') as HTMLElement;
    expect(
      within(upcomingCard).getByRole('button', { name: /cancel booking/i })
    ).toBeInTheDocument();

    const cancelledCard = screen
      .getByText('Cancelled Jazz Night')
      .closest('article') as HTMLElement;
    expect(
      within(cancelledCard).queryByRole('button', { name: /cancel booking/i })
    ).toBeNull();

    const pastCard = screen
      .getByText('Past Tech Summit')
      .closest('article') as HTMLElement;
    expect(
      within(pastCard).queryByRole('button', { name: /cancel booking/i })
    ).toBeNull();
    expect(
      within(pastCard).getByText(/event already started/i)
    ).toBeInTheDocument();
  });

  it('cancels a booking when confirmed and updates UI status to cancelled', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValueOnce({
      id: 'bk-upcoming-confirmed',
      user: 'u1',
      event: 'ev-1',
      tickets: 2,
      totalPrice: 300,
      bookedAt: new Date().toISOString(),
      status: 'cancelled',
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    const cancelBtn = await screen.findByRole('button', {
      name: /cancel booking/i,
    });
    await user.click(cancelBtn);

    const confirmBtn = screen.getByRole('button', {
      name: /confirm cancellation/i,
    });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(
        'bk-upcoming-confirmed'
      );
    });

    expect(
      await screen.findByText(/booking cancelled\. tickets returned to availability\./i)
    ).toBeInTheDocument();

    const upcomingCard = screen
      .getByText('Upcoming Rock Show')
      .closest('article') as HTMLElement;
    expect(within(upcomingCard).getByText('cancelled')).toBeInTheDocument();
    expect(
      within(upcomingCard).queryByRole('button', { name: /cancel booking/i })
    ).toBeNull();
  });
});
