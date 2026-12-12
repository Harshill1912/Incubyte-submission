import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { anEvent, daysFromNow, NOW } from '../test/factories';
import { EventCard } from './EventCard';

function renderCard(overrides = {}, onBook = vi.fn().mockResolvedValue(undefined)) {
  const event = anEvent(overrides);
  render(<EventCard event={event} now={NOW} onBook={onBook} />);
  return { event, onBook, user: userEvent.setup() };
}

describe('EventCard', () => {
  it('shows the event details', () => {
    renderCard({ name: 'Rock Fest', venue: 'Riverfront Arena', ticketPricePaise: 50_000, seatsAvailable: 100 });

    expect(screen.getByRole('heading', { name: 'Rock Fest' })).toBeInTheDocument();
    expect(screen.getByText('Riverfront Arena')).toBeInTheDocument();
    expect(screen.getByText('₹500.00')).toBeInTheDocument();
    expect(screen.getByText('100 seats left')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
  });

  it('books 1 ticket by default', async () => {
    const { event, onBook, user } = renderCard();

    await user.click(screen.getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalledWith(event, 1);
  });

  it('lets the user choose how many tickets to book and shows the total', async () => {
    const { event, onBook, user } = renderCard({ ticketPricePaise: 50_000 });

    const tickets = screen.getByLabelText('Tickets');
    await user.clear(tickets);
    await user.type(tickets, '3');

    expect(screen.getByText('Total ₹1,500.00')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(onBook).toHaveBeenCalledWith(event, 3);
  });

  it('disables the button when the event is sold out', () => {
    renderCard({ seatsAvailable: 0 });

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(screen.getByLabelText('Tickets')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Book' })).not.toBeInTheDocument();
  });

  it('disables the button when the event has already started', () => {
    renderCard({ startsAt: daysFromNow(-1) });

    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled();
    expect(screen.getByLabelText('Tickets')).toBeDisabled();
  });

  it('does not allow more tickets than seats available', async () => {
    const { onBook, user } = renderCard({ seatsAvailable: 2 });

    const tickets = screen.getByLabelText('Tickets');
    await user.clear(tickets);
    await user.type(tickets, '3');

    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
    expect(screen.getByText('Only 2 seats left.')).toBeInTheDocument();
    expect(onBook).not.toHaveBeenCalled();
  });

  it.each(['0', '-1', '1.5', ''])('does not allow "%s" tickets', async (value) => {
    const { user } = renderCard();

    const tickets = screen.getByLabelText('Tickets');
    await user.clear(tickets);
    if (value) await user.type(tickets, value);

    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
  });

  it('disables the button while a booking is being sent, to prevent double clicks', async () => {
    let finishBooking: () => void = () => undefined;
    const onBook = vi.fn(() => new Promise<void>((resolve) => (finishBooking = resolve)));
    const { user } = renderCard({}, onBook);

    await user.click(screen.getByRole('button', { name: 'Book' }));

    expect(screen.getByRole('button', { name: 'Booking…' })).toBeDisabled();
    finishBooking();
    expect(await screen.findByRole('button', { name: 'Book' })).toBeEnabled();
  });
});
