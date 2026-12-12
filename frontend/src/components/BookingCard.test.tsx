import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { aBooking, daysFromNow, NOW } from '../test/factories';
import { BookingCard } from './BookingCard';

describe('BookingCard', () => {
  function setup(booking = aBooking()) {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    render(<BookingCard booking={booking} now={NOW} onCancel={onCancel} />);
    return { booking, onCancel, user: userEvent.setup() };
  }

  it('shows the event, the tickets, the total paid and the status', () => {
    setup(aBooking({ tickets: 2, totalPricePaise: 100_000 }));

    expect(screen.getByRole('heading', { name: 'Rock Fest' })).toBeInTheDocument();
    expect(screen.getByText('Riverfront Arena')).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹1,000.00')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('offers Cancel on a confirmed booking of an event that has not started', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeEnabled();
  });

  it('asks for confirmation before cancelling', async () => {
    const { booking, onCancel, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }));
    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('keeps the booking when the user changes their mind', async () => {
    const { onCancel, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));

    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();
  });

  it('has no Cancel button on a booking that is already cancelled', () => {
    setup(aBooking({ status: 'cancelled' }));

    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('has no Cancel button once the event has started', () => {
    const booking = aBooking();
    booking.event.startsAt = daysFromNow(-1);
    setup(booking);

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.getByText('This event has started, so the booking can no longer be cancelled.')).toBeInTheDocument();
  });
});
