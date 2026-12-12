import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { anEvent } from '../test/factories';
import { EventForm } from './EventForm';

describe('EventForm', () => {
  async function fillNewEvent(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Event code'), 'ROCK-26');
    await user.type(screen.getByLabelText('Name'), 'Rock Fest');
    await user.type(screen.getByLabelText('Venue'), 'Riverfront Arena');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2027-01-15T18:30' } });
    await user.type(screen.getByLabelText('Ticket price (₹)'), '499.50');
    await user.type(screen.getByLabelText('Seats available'), '120');
  }

  it('creates an event with the price in paise and the date as ISO text', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<EventForm onSubmit={onSubmit} />);

    await fillNewEvent(user);
    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-26',
      name: 'Rock Fest',
      venue: 'Riverfront Arena',
      category: 'concert',
      startsAt: new Date(2027, 0, 15, 18, 30).toISOString(),
      ticketPricePaise: 49_950,
      seatsAvailable: 120,
    });
  });

  it('clears the form after an event was added', async () => {
    const user = userEvent.setup();
    render(<EventForm onSubmit={vi.fn().mockResolvedValue(undefined)} />);

    await fillNewEvent(user);
    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByLabelText('Event code')).toHaveValue('');
  });

  it('asks for the missing fields instead of submitting', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<EventForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please fill in every field.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the error from the server, e.g. a duplicate event code, and keeps the typed values', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(409, 'EVENT_CODE_TAKEN', 'An event with the code ROCK-26 already exists.'));
    const user = userEvent.setup();
    render(<EventForm onSubmit={onSubmit} />);

    await fillNewEvent(user);
    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with the code ROCK-26 already exists.');
    expect(screen.getByLabelText('Event code')).toHaveValue('ROCK-26');
  });

  it('starts with the current values when editing and has no seats field', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    // A start time on a whole minute, because the date-time field does not keep seconds.
    const event = anEvent({
      code: 'ROCK-26',
      name: 'Rock Fest',
      ticketPricePaise: 50_000,
      startsAt: new Date(2027, 0, 15, 18, 30).toISOString(),
    });
    render(<EventForm initial={event} onSubmit={onSubmit} onCancel={vi.fn()} />);

    expect(screen.getByLabelText('Event code')).toHaveValue('ROCK-26');
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveValue(500);
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Rock Fest 2027');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-26',
      name: 'Rock Fest 2027',
      venue: event.venue,
      category: 'concert',
      startsAt: event.startsAt,
      ticketPricePaise: 50_000,
    });
  });
});
