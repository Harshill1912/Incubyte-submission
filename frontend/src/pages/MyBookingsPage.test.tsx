import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { bookingsApi } from '../api/bookings';
import { ApiError } from '../api/client';
import { aBooking, aUser } from '../test/factories';
import { renderPage } from '../test/render';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/bookings');

describe('MyBookingsPage', () => {
  // Far in the future so the booking can still be cancelled whatever the real date is.
  const upcoming = aBooking({ id: 'b1', tickets: 3 });
  upcoming.event = { ...upcoming.event, name: 'Rock Fest', startsAt: '2999-01-01T10:00:00.000Z' };

  beforeEach(() => {
    vi.mocked(bookingsApi.listMine).mockReset().mockResolvedValue([upcoming]);
    vi.mocked(bookingsApi.cancel).mockReset();
  });

  const renderBookings = () => renderPage(<MyBookingsPage />, { route: '/bookings', loggedInAs: aUser() });

  it("lists the user's bookings", async () => {
    renderBookings();

    expect(await screen.findByRole('heading', { name: 'Rock Fest' })).toBeInTheDocument();
    expect(screen.getByText('3 tickets')).toBeInTheDocument();
  });

  it('cancels a booking, tells the user and reloads the list', async () => {
    vi.mocked(bookingsApi.cancel).mockResolvedValue({ ...upcoming, status: 'cancelled' });
    const { user } = renderBookings();
    await screen.findByRole('heading', { name: 'Rock Fest' });
    vi.mocked(bookingsApi.listMine).mockResolvedValue([{ ...upcoming, status: 'cancelled' }]);

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled. 3 tickets were returned.');
    expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('shows the error from the server when cancelling is rejected', async () => {
    vi.mocked(bookingsApi.cancel).mockRejectedValue(
      new ApiError(409, 'EVENT_ALREADY_STARTED', 'This event has already started.'),
    );
    const { user } = renderBookings();
    await screen.findByRole('heading', { name: 'Rock Fest' });

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started.');
  });

  it('invites the user to browse events when there are no bookings yet', async () => {
    vi.mocked(bookingsApi.listMine).mockResolvedValue([]);
    renderBookings();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });
});
