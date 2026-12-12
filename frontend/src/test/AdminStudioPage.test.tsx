import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../api/auth.api';
import { TOKEN_STORAGE_KEY } from '../api/client';
import { eventsApi } from '../api/events.api';
import type { Event } from '../api/types';
import { AdminRoute } from '../components/RouteGuards';
import { AuthProvider } from '../context/AuthContext';
import { AdminStudioPage } from '../pages/AdminStudioPage';

vi.mock('../api/auth.api', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    getMe: vi.fn(),
  },
}));

vi.mock('../api/events.api', () => ({
  eventsApi: {
    getUpcomingEvents: vi.fn(),
    searchEvents: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
    importLiveEvents: vi.fn(),
  },
}));

const sampleEvent: Event = {
  id: 'ev-admin-1',
  eventCode: 'EVT-101',
  name: 'Neon Synth Live',
  venue: 'Pulse Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 120,
  seatsAvailable: 40,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const renderAdminRoute = () =>
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<div>Public Dashboard</div>} />
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminStudioPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

describe('AdminRoute & AdminStudioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('redirects regular users away from /admin', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
    vi.mocked(authApi.getMe).mockResolvedValueOnce({
      id: 'u-1',
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user',
    });

    renderAdminRoute();

    expect(await screen.findByText('Public Dashboard')).toBeInTheDocument();
    expect(screen.queryByText(/manage live events/i)).toBeNull();
  });

  it('allows admin to create events, displays 409 duplicate errors inline, and adds seats', async () => {
    const user = userEvent.setup();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt');
    vi.mocked(authApi.getMe).mockResolvedValueOnce({
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    });
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValueOnce([sampleEvent]);

    renderAdminRoute();

    expect((await screen.findAllByText('Neon Synth Live')).length).toBeGreaterThan(0);

    // Open Create Event modal and test 409 duplicate eventCode error
    await user.click(screen.getByRole('button', { name: /create event/i }));

    const createDialog = screen.getByRole('dialog');
    await user.type(within(createDialog).getByLabelText('Event Code'), 'EVT-101');
    await user.type(
      within(createDialog).getByLabelText('Event Name'),
      'Duplicate Concert'
    );
    await user.type(within(createDialog).getByLabelText('Venue'), 'Grand Hall');

    const conflictErr = new AxiosError(
      'Request failed with status code 409',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 409,
        statusText: 'Conflict',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          status: 'error',
          message: 'Event code "EVT-101" is already in use',
        },
      }
    );
    vi.mocked(eventsApi.createEvent).mockRejectedValueOnce(conflictErr);

    await user.click(
      within(createDialog).getByRole('button', { name: /^create event$/i })
    );

    expect(
      await within(createDialog).findByText(
        'Event code "EVT-101" is already in use'
      )
    ).toBeInTheDocument();
    // Modal remains open with user's input intact
    expect(within(createDialog).getByLabelText('Event Name')).toHaveValue(
      'Duplicate Concert'
    );

    // Fix code and submit successfully
    const codeInput = within(createDialog).getByLabelText('Event Code');
    await user.clear(codeInput);
    await user.type(codeInput, 'EVT-202');

    const createdEvent: Event = {
      ...sampleEvent,
      id: 'ev-admin-2',
      eventCode: 'EVT-202',
      name: 'Duplicate Concert',
      venue: 'Grand Hall',
    };
    vi.mocked(eventsApi.createEvent).mockResolvedValueOnce(createdEvent);

    await user.click(
      within(createDialog).getByRole('button', { name: /^create event$/i })
    );

    await waitFor(() => {
      expect(eventsApi.createEvent).toHaveBeenCalledTimes(2);
    });
    expect((await screen.findAllByText('EVT-202')).length).toBeGreaterThan(0);

    // Open Add Seats modal on the first event row
    const addSeatsButtons = screen.getAllByRole('button', {
      name: /add seats/i,
    });
    await user.click(addSeatsButtons[0]);

    vi.mocked(eventsApi.addSeats).mockResolvedValueOnce({
      ...sampleEvent,
      seatsAvailable: 65,
    });

    // Default preset is 25 -> 40 + 25 = 65
    await user.click(screen.getByRole('button', { name: /confirm add/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith('ev-admin-1', 25);
    });
    expect((await screen.findAllByText('65')).length).toBeGreaterThan(0);
  });
});
