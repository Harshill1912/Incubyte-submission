import { useState } from 'react';
import type { Booking } from '../api/types';
import { canCancel } from '../lib/booking-rules';
import { formatDateTime, formatPrice } from '../lib/format';
import { CategoryBadge } from './CategoryBadge';

interface BookingCardProps {
  booking: Booking;
  now: Date;
  onCancel: (booking: Booking) => Promise<void> | void;
}

/** One booking with its event details and, while it is still allowed, a Cancel button. */
export function BookingCard({ booking, now, onCancel }: BookingCardProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const isCancelled = booking.status === 'cancelled';
  const cancellable = canCancel(booking, now);

  async function handleConfirm() {
    setIsCancelling(true);
    try {
      await onCancel(booking);
    } finally {
      setIsCancelling(false);
      setIsConfirming(false);
    }
  }

  return (
    <article className={`card p-5 transition duration-500 ease-out ${isCancelled ? 'opacity-60 saturate-50' : 'hover:border-white/20'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CategoryBadge category={booking.event.category} />
          <h3 className="text-lg font-semibold tracking-tight text-white">{booking.event.name}</h3>
          <p className="text-sm text-zinc-300">
            <span aria-hidden="true">📅 </span>
            {formatDateTime(booking.event.startsAt)}
          </p>
          <p className="text-sm text-zinc-300">
            <span aria-hidden="true">📍 </span>
            <span>{booking.event.venue}</span>
          </p>
        </div>
        <span
          key={booking.status}
          className={`animate-pop rounded-full px-3 py-1 text-xs font-semibold ${
            isCancelled ? 'border border-white/10 bg-white/5 text-zinc-400' : 'border border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {isCancelled ? 'Cancelled' : 'Confirmed'}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-white/5 pt-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-zinc-400">Tickets</dt>
          <dd className="font-semibold text-white">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-400">Total paid</dt>
          <dd className="font-semibold text-white">{formatPrice(booking.totalPricePaise)}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-xs text-zinc-400">Booked on</dt>
          <dd className="text-zinc-200">{formatDateTime(booking.bookedAt)}</dd>
        </div>
      </dl>

      {cancellable && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {isConfirming ? (
            <>
              <span className="mr-auto text-sm text-zinc-300">Cancel this booking?</span>
              <button type="button" className="btn btn-secondary" onClick={() => setIsConfirming(false)} disabled={isCancelling}>
                Keep booking
              </button>
              <button type="button" className="btn btn-danger" onClick={handleConfirm} disabled={isCancelling}>
                {isCancelling ? 'Cancelling…' : 'Yes, cancel'}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setIsConfirming(true)}>
              Cancel booking
            </button>
          )}
        </div>
      )}
      {!cancellable && !isCancelled && (
        <p className="mt-4 text-xs text-zinc-400">
          This event has started, so the booking can no longer be cancelled.
        </p>
      )}
    </article>
  );
}
