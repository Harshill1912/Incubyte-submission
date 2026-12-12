import { aBooking, anEvent, daysFromNow, NOW } from '../test/factories';
import { bookingBlocker, canCancel } from './booking-rules';

describe('bookingBlocker', () => {
  it('allows booking an upcoming event that has seats', () => {
    expect(bookingBlocker(anEvent(), NOW)).toBeNull();
  });

  it('blocks a sold-out event', () => {
    expect(bookingBlocker(anEvent({ seatsAvailable: 0 }), NOW)).toBe('sold_out');
  });

  it('blocks an event that has already started', () => {
    expect(bookingBlocker(anEvent({ startsAt: daysFromNow(-1) }), NOW)).toBe('started');
  });

  it('treats an event starting exactly now as started', () => {
    expect(bookingBlocker(anEvent({ startsAt: NOW.toISOString() }), NOW)).toBe('started');
  });

  it('reports "started" for an event that is both started and sold out', () => {
    expect(bookingBlocker(anEvent({ startsAt: daysFromNow(-1), seatsAvailable: 0 }), NOW)).toBe('started');
  });
});

describe('canCancel', () => {
  it('is true for a confirmed booking of an event that has not started', () => {
    expect(canCancel(aBooking(), NOW)).toBe(true);
  });

  it('is false for a booking that is already cancelled', () => {
    expect(canCancel(aBooking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('is false once the event has started', () => {
    const booking = aBooking();
    booking.event.startsAt = daysFromNow(-1);

    expect(canCancel(booking, NOW)).toBe(false);
  });
});
