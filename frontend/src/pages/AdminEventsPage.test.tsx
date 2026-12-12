import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/events';
import { anEvent, aUser } from '../test/factories';
import { renderPage } from '../test/render';
import { AdminEventsPage } from './AdminEventsPage';

vi.mock('../api/events');

describe('AdminEventsPage', () => {
  const rockFest = anEvent({ id: 'e1', code: 'ROCK-26', name: 'Rock Fest', seatsAvailable: 40 });

  beforeEach(() => {
    vi.mocked(eventsApi.search).mockReset().mockResolvedValue([rockFest]);
    vi.mocked(eventsApi.create).mockReset().mockResolvedValue(rockFest);
    vi.mocked(eventsApi.update).mockReset().mockResolvedValue(rockFest);
    vi.mocked(eventsApi.remove).mockReset().mockResolvedValue(undefined);
    vi.mocked(eventsApi.addSeats).mockReset().mockResolvedValue(rockFest);
  });

  const renderAdmin = () =>
    renderPage(<AdminEventsPage />, { route: '/admin', loggedInAs: aUser({ role: 'admin' }) });
  const rowOf = async (name: string) => (await screen.findByText(name)).closest('li') as HTMLElement;

  it('lists every event, including past ones', async () => {
    renderAdmin();

    expect(await screen.findByText('Rock Fest')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({});
  });

  it('adds an event and reloads the list', async () => {
    const { user } = renderAdmin();
    await screen.findByText('Rock Fest');

    await user.type(screen.getByLabelText('Event code'), 'JAZZ-01');
    await user.type(screen.getByLabelText('Name'), 'Jazz Night');
    await user.type(screen.getByLabelText('Venue'), 'Town Hall');
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2027-03-01T19:00' } });
    await user.type(screen.getByLabelText('Ticket price (₹)'), '300');
    await user.type(screen.getByLabelText('Seats available'), '80');
    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Event added.');
    expect(eventsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'JAZZ-01', name: 'Jazz Night', ticketPricePaise: 30_000, seatsAvailable: 80 }),
    );
    expect(eventsApi.search).toHaveBeenCalledTimes(2);
  });

  it('adds seats to an event', async () => {
    const { user } = renderAdmin();
    const row = await rowOf('Rock Fest');

    await user.type(within(row).getByLabelText('Seats to add'), '50');
    await user.click(within(row).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Added 50 seats to Rock Fest.');
    expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
  });

  it('deletes an event after confirmation', async () => {
    const { user } = renderAdmin();
    const row = await rowOf('Rock Fest');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    expect(eventsApi.remove).not.toHaveBeenCalled();
    await user.click(within(row).getByRole('button', { name: 'Confirm delete' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Rock Fest was deleted.');
    expect(eventsApi.remove).toHaveBeenCalledWith('e1');
  });

  it('shows the error from the server when an event cannot be deleted', async () => {
    vi.mocked(eventsApi.remove).mockRejectedValue(
      new ApiError(409, 'EVENT_HAS_BOOKINGS', 'This event has bookings and cannot be deleted.'),
    );
    const { user } = renderAdmin();
    const row = await rowOf('Rock Fest');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    await user.click(within(row).getByRole('button', { name: 'Confirm delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has bookings and cannot be deleted.');
  });

  it('edits an event', async () => {
    const { user } = renderAdmin();
    const row = await rowOf('Rock Fest');

    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    const name = screen.getByLabelText('Name');
    expect(name).toHaveValue('Rock Fest');
    await user.clear(name);
    await user.type(name, 'Rock Fest 2027');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Event updated.');
    expect(eventsApi.update).toHaveBeenCalledWith(
      'e1',
      expect.objectContaining({ name: 'Rock Fest 2027', code: 'ROCK-26' }),
    );
    expect(screen.getByRole('button', { name: 'Add event' })).toBeInTheDocument();
  });
});
