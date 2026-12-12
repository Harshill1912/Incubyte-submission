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
    <article className={`card p-5 ${isCancelled ? 'opacity-75' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CategoryBadge category={booking.event.category} />
          <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>
          <p className="text-sm text-slate-600">
            <span aria-hidden="true">📅 </span>
            {formatDateTime(booking.event.startsAt)}
          </p>
          <p className="text-sm text-slate-600">
            <span aria-hidden="true">📍 </span>
            <span>{booking.event.venue}</span>
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isCancelled ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {isCancelled ? 'Cancelled' : 'Confirmed'}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-slate-500">Tickets</dt>
          <dd className="font-semibold text-slate-900">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Total paid</dt>
          <dd className="font-semibold text-slate-900">{formatPrice(booking.totalPricePaise)}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-xs text-slate-500">Booked on</dt>
          <dd className="text-slate-700">{formatDateTime(booking.bookedAt)}</dd>
        </div>
      </dl>

      {cancellable && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {isConfirming ? (
            <>
              <span className="mr-auto text-sm text-slate-600">Cancel this booking?</span>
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
        <p className="mt-4 text-xs text-slate-500">
          This event has started, so the booking can no longer be cancelled.
        </p>
      )}
    </article>
  );
}
