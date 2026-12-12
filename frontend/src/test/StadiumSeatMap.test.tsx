import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StadiumSeatMap } from '../components/StadiumSeatMap';

function Harness({
  ticketPrice = 100,
  seatsAvailable = 5,
  initialTickets = 1,
  initialSeats = ['VIP-A1'],
}: {
  ticketPrice?: number;
  seatsAvailable?: number;
  initialTickets?: number;
  initialSeats?: string[];
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [selectedSeats, setSelectedSeats] = useState<string[]>(initialSeats);

  return (
    <StadiumSeatMap
      ticketPrice={ticketPrice}
      seatsAvailable={seatsAvailable}
      isPast={false}
      tickets={tickets}
      selectedSeats={selectedSeats}
      onTicketsAndSeatsChange={(nextTickets, nextSeats) => {
        setTickets(nextTickets);
        setSelectedSeats(nextSeats);
      }}
      onContinue={vi.fn()}
    />
  );
}

describe('StadiumSeatMap', () => {
  it('updates ticket count and total price when seats are toggled on the map', async () => {
    const user = userEvent.setup();
    render(<Harness ticketPrice={100} seatsAvailable={5} />);

    // Initially 1 seat (VIP-A1) -> $100
    const qtyInput = screen.getByLabelText('Number of tickets') as HTMLInputElement;
    expect(qtyInput.value).toBe('1');
    expect(screen.getAllByText('$100').length).toBeGreaterThan(0);

    // Click two more seats in the active VIP Pit section (A2, A3)
    await user.click(screen.getByRole('button', { name: 'A2' }));
    await user.click(screen.getByRole('button', { name: 'A3' }));

    expect(qtyInput.value).toBe('3');
    expect(screen.getByText('Selected Seats (3)')).toBeInTheDocument();
    expect(screen.getAllByText('$300').length).toBeGreaterThan(0);
  });

  it('prevents selecting more tickets than seatsAvailable', async () => {
    const user = userEvent.setup();
    render(<Harness ticketPrice={100} seatsAvailable={2} />);

    const qtyInput = screen.getByLabelText('Number of tickets') as HTMLInputElement;

    // Select A2 -> now at max (2)
    await user.click(screen.getByRole('button', { name: 'A2' }));
    expect(qtyInput.value).toBe('2');

    // Attempt to click A3 (button is disabled because only 2 seats are open in view)
    const a3Btn = screen.getByRole('button', { name: 'A3' });
    expect(a3Btn).toBeDisabled();

    // Attempt to type a higher number into the ticket quantity input -> clamps to 2
    fireEvent.change(qtyInput, { target: { value: '5' } });
    expect(qtyInput.value).toBe('2');
  });

  it('synchronizes selected seats when the numeric ticket input changes', async () => {
    const user = userEvent.setup();
    render(<Harness ticketPrice={50} seatsAvailable={6} />);

    await user.click(screen.getByLabelText('Increase ticket count'));
    await user.click(screen.getByLabelText('Increase ticket count'));

    const qtyInput = screen.getByLabelText('Number of tickets') as HTMLInputElement;
    expect(qtyInput.value).toBe('3');
    expect(screen.getByText('Selected Seats (3)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'A1' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'A2' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'A3' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getAllByText('$150').length).toBeGreaterThan(0);
  });
});
