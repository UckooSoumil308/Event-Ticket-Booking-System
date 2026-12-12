import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Event } from '../api/types';
import { EventCard } from '../components/EventCard';

const makeEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 'evt-1',
  eventCode: 'CONC-101',
  name: 'Midnight Echoes Concert',
  venue: 'Grand Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 150,
  seatsAvailable: 42,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('EventCard', () => {
  it('renders event name, venue, formatted price, and available seats', () => {
    render(
      <MemoryRouter>
        <EventCard event={makeEvent()} />
      </MemoryRouter>
    );

    expect(screen.getByText('Midnight Echoes Concert')).toBeInTheDocument();
    expect(screen.getByText('Grand Arena')).toBeInTheDocument();
    expect(screen.getByText('$150')).toBeInTheDocument();
    expect(screen.getByText('42 seats left')).toBeInTheDocument();
    expect(screen.getByText('CONC-101')).toBeInTheDocument();
  });

  it('enables the Book button for an upcoming event with seats available', () => {
    render(
      <MemoryRouter>
        <EventCard event={makeEvent({ seatsAvailable: 5 })} />
      </MemoryRouter>
    );

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();
  });

  it('disables the Book button with "Sold Out" when seatsAvailable is 0', () => {
    render(
      <MemoryRouter>
        <EventCard event={makeEvent({ seatsAvailable: 0 })} />
      </MemoryRouter>
    );

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();
  });

  it('disables the Book button with "Event Started" when dateTime is in the past', () => {
    const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    render(
      <MemoryRouter>
        <EventCard event={makeEvent({ dateTime: pastIso, seatsAvailable: 20 })} />
      </MemoryRouter>
    );

    const pastBtn = screen.getByRole('button', { name: /event started/i });
    expect(pastBtn).toBeDisabled();
  });
});
