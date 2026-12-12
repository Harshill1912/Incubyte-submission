import { screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { bookingsApi } from '../api/bookings';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/events';
import { aBooking, anEvent, aUser, daysFromNow } from '../test/factories';
import { renderPage } from '../test/render';
import { EventsPage } from './EventsPage';

vi.mock('../api/events');
vi.mock('../api/bookings');

describe('EventsPage', () => {
  // Far in the future so the events count as upcoming whatever the real date is.
  const rockFest = anEvent({ id: 'e1', name: 'Rock Fest', startsAt: '2999-01-01T10:00:00.000Z', seatsAvailable: 10 });
  const jazzNight = anEvent({ id: 'e2', code: 'JAZZ', name: 'Jazz Night', startsAt: '2999-02-01T10:00:00.000Z', seatsAvailable: 0 });

  beforeEach(() => {
    vi.mocked(eventsApi.listUpcoming).mockReset().mockResolvedValue([rockFest, jazzNight]);
    vi.mocked(eventsApi.search).mockReset().mockResolvedValue([jazzNight]);
    vi.mocked(bookingsApi.book).mockReset();
  });

  const renderEvents = () => renderPage(<EventsPage />, { loggedInAs: aUser() });
  const cardOf = async (name: string) =>
    (await screen.findByRole('heading', { name })).closest('article') as HTMLElement;

  it('lists the upcoming events', async () => {
    renderEvents();

    expect(await screen.findByRole('heading', { name: 'Rock Fest' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
  });

  it('disables booking for a sold-out event', async () => {
    renderEvents();

    const card = await cardOf('Jazz Night');

    expect(within(card).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('books tickets, confirms it to the user and refreshes the seats', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue(aBooking({ tickets: 1, totalPricePaise: 50_000 }));
    const { user } = renderEvents();
    const card = await cardOf('Rock Fest');

    await user.click(within(card).getByRole('button', { name: 'Book' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 1 ticket for Rock Fest');
    expect(bookingsApi.book).toHaveBeenCalledWith('e1', 1);
    expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('shows the clear error from the server when a booking is rejected', async () => {
    vi.mocked(bookingsApi.book).mockRejectedValue(
      new ApiError(409, 'INSUFFICIENT_SEATS', 'Cannot book 1 ticket(s): only 0 seat(s) available.'),
    );
    const { user } = renderEvents();
    const card = await cardOf('Rock Fest');

    await user.click(within(card).getByRole('button', { name: 'Book' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('only 0 seat(s) available');
  });

  it('searches with the chosen filters', async () => {
    const { user } = renderEvents();
    await screen.findByRole('heading', { name: 'Rock Fest' });

    await user.type(screen.getByLabelText('Event name'), 'jazz');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(eventsApi.search).toHaveBeenCalledWith({ name: 'jazz' });
    expect(await screen.findByText('1 event found')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Rock Fest' })).not.toBeInTheDocument();
  });

  it('says so when no events match', async () => {
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([]);
    renderEvents();

    expect(await screen.findByText('No events found')).toBeInTheDocument();
  });

  it('shows an error when the events cannot be loaded', async () => {
    vi.mocked(eventsApi.listUpcoming).mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));
    renderEvents();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
  });

  it('disables booking for an event that has already started (shown by a search)', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue([anEvent({ id: 'old', name: 'Old Show', startsAt: daysFromNow(-4000) })]);
    const { user } = renderEvents();
    await screen.findByRole('heading', { name: 'Rock Fest' });

    await user.type(screen.getByLabelText('Event name'), 'old');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const card = await cardOf('Old Show');
    expect(within(card).getByRole('button', { name: 'Event started' })).toBeDisabled();
  });
});
