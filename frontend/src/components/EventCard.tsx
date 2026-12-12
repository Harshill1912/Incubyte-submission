import { type FormEvent, type ReactNode, useState } from 'react';
import type { EventItem } from '../api/types';
import { bookingBlocker } from '../lib/booking-rules';
import { formatDateTime, formatPrice } from '../lib/format';
import { CategoryBadge } from './CategoryBadge';

interface EventCardProps {
  event: EventItem;
  /** The current time, passed in so the card can tell whether the event has started. */
  now: Date;
  onBook: (event: EventItem, tickets: number) => Promise<void> | void;
  /** Extra controls shown under the card, e.g. admin actions. */
  footer?: ReactNode;
}

/** One event with its details, a ticket-count field and the Book button. */
export function EventCard({ event, now, onBook, footer }: EventCardProps) {
  const [ticketsText, setTicketsText] = useState('1');
  const [isBooking, setIsBooking] = useState(false);

  const blocker = bookingBlocker(event, now);
  const tickets = Number(ticketsText);
  const isValidCount = ticketsText.trim() !== '' && Number.isInteger(tickets) && tickets >= 1;
  const exceedsSeats = isValidCount && tickets > event.seatsAvailable;
  const canBook = blocker === null && isValidCount && !exceedsSeats && !isBooking;
  const inputId = `tickets-${event.id}`;

  async function handleSubmit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!canBook) return;
    setIsBooking(true);
    try {
      await onBook(event, tickets);
      setTicketsText('1');
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <article className="card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-xs text-slate-400">{event.code}</span>
        </div>

        <h3 className="text-lg leading-snug font-bold text-slate-900">{event.name}</h3>

        <dl className="space-y-1.5 text-sm text-slate-600">
          <div className="flex gap-2">
            <dt aria-hidden="true">📅</dt>
            <dd>{formatDateTime(event.startsAt)}</dd>
          </div>
          <div className="flex gap-2">
            <dt aria-hidden="true">📍</dt>
            <dd>{event.venue}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-xl font-bold text-slate-900">{formatPrice(event.ticketPricePaise)}</p>
            <p className="text-xs text-slate-500">per ticket</p>
          </div>
          <SeatsLeft seats={event.seatsAvailable} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-slate-50/70 p-4" noValidate>
        <div className="flex items-end gap-3">
          <div className="w-24">
            <label htmlFor={inputId} className="label">
              Tickets
            </label>
            <input
              id={inputId}
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(event.seatsAvailable, 1)}
              step={1}
              className="input"
              value={ticketsText}
              onChange={(change) => setTicketsText(change.target.value)}
              disabled={blocker !== null}
            />
          </div>
          <button type="submit" className="btn btn-primary flex-1" disabled={!canBook}>
            {buttonLabel(blocker, isBooking)}
          </button>
        </div>

        <p className="mt-2 min-h-5 text-xs text-slate-500" aria-live="polite">
          {blocker === null && !isValidCount && (
            <span className="text-rose-600">Enter a whole number of at least 1.</span>
          )}
          {blocker === null && exceedsSeats && (
            <span className="text-rose-600">
              Only {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left.
            </span>
          )}
          {canBook && <span>Total {formatPrice(event.ticketPricePaise * tickets)}</span>}
        </p>
      </form>

      {footer && <div className="border-t border-slate-100 p-4">{footer}</div>}
    </article>
  );
}

function buttonLabel(blocker: ReturnType<typeof bookingBlocker>, isBooking: boolean): string {
  if (blocker === 'started') return 'Event started';
  if (blocker === 'sold_out') return 'Sold out';
  return isBooking ? 'Booking…' : 'Book';
}

function SeatsLeft({ seats }: { seats: number }) {
  if (seats === 0) {
    return <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700">Sold out</span>;
  }
  const isLow = seats <= 10;
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        isLow ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {seats} {seats === 1 ? 'seat' : 'seats'} left
    </span>
  );
}
