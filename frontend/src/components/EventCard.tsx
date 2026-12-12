import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import type { EventItem } from '../api/types';
import { bookingBlocker } from '../lib/booking-rules';
import { formatDateTime, formatPrice } from '../lib/format';
import { CATEGORY_STYLES, CategoryBadge } from './CategoryBadge';

interface EventCardProps {
  event: EventItem;
  /** The current time, passed in so the card can tell whether the event has started. */
  now: Date;
  /** Books the tickets. Resolve with true when the booking went through, so the card can celebrate. */
  onBook: (event: EventItem, tickets: number) => Promise<boolean | void> | boolean | void;
  /** Extra controls shown under the card, e.g. admin actions. */
  footer?: ReactNode;
}

/** One event with its details, a ticket-count field and the Book button. */
export function EventCard({ event, now, onBook, footer }: EventCardProps) {
  const [ticketsText, setTicketsText] = useState('1');
  const [isBooking, setIsBooking] = useState(false);
  const [justBooked, setJustBooked] = useState(false);

  // The "Booked!" confirmation hides itself again after a moment.
  useEffect(() => {
    if (!justBooked) return;
    const timer = setTimeout(() => setJustBooked(false), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [justBooked]);

  const blocker = bookingBlocker(event, now);
  const tickets = Number(ticketsText);
  const isValidCount = ticketsText.trim() !== '' && Number.isInteger(tickets) && tickets >= 1;
  const exceedsSeats = isValidCount && tickets > event.seatsAvailable;
  const canBook = blocker === null && isValidCount && !exceedsSeats && !isBooking;
  const style = CATEGORY_STYLES[event.category];
  const inputId = `tickets-${event.id}`;

  async function handleSubmit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!canBook) return;
    setIsBooking(true);
    try {
      const booked = await onBook(event, tickets);
      setTicketsText('1');
      if (booked === true) setJustBooked(true);
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <article
      className={`card group relative flex flex-col overflow-hidden transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-violet-500/10 ${
        justBooked ? 'border-emerald-400/40 shadow-emerald-500/20' : 'hover:border-white/20'
      }`}
    >
      {justBooked && <BookedOverlay />}
      {/* Poster: a soft gradient in the category colour, like a gig poster. */}
      <div className={`relative h-36 overflow-hidden bg-gradient-to-br ${style.poster}`}>
        <span
          className="absolute -right-3 -bottom-6 text-8xl opacity-30 transition duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6 group-hover:opacity-50"
          aria-hidden="true"
        >
          {style.icon}
        </span>
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3">
          <CategoryBadge category={event.category} />
          <span className="rounded-full border border-white/10 bg-canvas/40 px-2.5 py-0.5 font-mono text-[11px] tracking-wider text-zinc-300 backdrop-blur">
            {event.code}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-canvas/50 to-transparent" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-white">{event.name}</h3>

        <dl className="space-y-1.5 text-sm text-zinc-400">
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
            <p className="text-2xl font-semibold tracking-tight text-white">{formatPrice(event.ticketPricePaise)}</p>
            <p className="text-xs text-zinc-500">per ticket</p>
          </div>
          <SeatsLeft seats={event.seatsAvailable} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/5 bg-white/[0.03] p-4" noValidate>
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
            {isBooking && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#fff]/30 border-t-[#fff]" aria-hidden="true" />
            )}
            {buttonLabel(blocker, isBooking)}
          </button>
        </div>

        <p className="mt-2 min-h-5 text-xs text-zinc-400" aria-live="polite">
          {blocker === null && !isValidCount && (
            <span className="text-rose-400">Enter a whole number of at least 1.</span>
          )}
          {blocker === null && exceedsSeats && (
            <span className="text-rose-400">
              Only {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left.
            </span>
          )}
          {canBook && <span>Total {formatPrice(event.ticketPricePaise * tickets)}</span>}
        </p>
      </form>

      {footer && <div className="border-t border-white/5 p-4">{footer}</div>}
    </article>
  );
}

const CONFIRMATION_MS = 2600;

/** Covers the card for a moment after a successful booking. */
function BookedOverlay() {
  return (
    <div
      role="status"
      className="animate-fade bg-canvas/75 absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 backdrop-blur-md"
    >
      <span
        className="animate-pop flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-3xl text-[#fff] shadow-lg shadow-emerald-500/40"
        aria-hidden="true"
      >
        ✓
      </span>
      <p className="animate-rise text-lg font-semibold tracking-tight text-white">Booked!</p>
      <p className="animate-rise text-sm text-zinc-400">Your tickets are in My bookings.</p>
    </div>
  );
}

function buttonLabel(blocker: ReturnType<typeof bookingBlocker>, isBooking: boolean): string {
  if (blocker === 'started') return 'Event started';
  if (blocker === 'sold_out') return 'Sold out';
  return isBooking ? 'Booking…' : 'Book';
}

function SeatsLeft({ seats }: { seats: number }) {
  if (seats === 0) {
    return <span className="rounded-full border border-rose-400/25 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300">Sold out</span>;
  }
  const isLow = seats <= 10;
  return (
    <span
      key={seats}
      className={`animate-pop rounded-full border px-2.5 py-1 text-xs font-medium ${
        isLow ? 'border-amber-400/25 bg-amber-500/10 text-amber-200' : 'border-white/10 bg-white/5 text-zinc-300'
      }`}
    >
      {seats} {seats === 1 ? 'seat' : 'seats'} left
    </span>
  );
}
