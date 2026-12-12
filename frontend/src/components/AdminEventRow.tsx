import { type FormEvent, useState } from 'react';
import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { CategoryBadge } from './CategoryBadge';

interface AdminEventRowProps {
  event: EventItem;
  hasStarted: boolean;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => Promise<void>;
  onAddSeats: (event: EventItem, seats: number) => Promise<void>;
}

/** One event in the admin list with its Edit, Add seats and Delete controls. */
export function AdminEventRow({ event, hasStarted, onEdit, onDelete, onAddSeats }: AdminEventRowProps) {
  const [seatsText, setSeatsText] = useState('');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const seats = Number(seatsText);
  const canAddSeats = seatsText.trim() !== '' && Number.isInteger(seats) && seats >= 1 && !isBusy;
  const seatsInputId = `add-seats-${event.id}`;

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    try {
      await action();
    } finally {
      setIsBusy(false);
    }
  }

  function handleAddSeats(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!canAddSeats) return;
    void run(async () => {
      await onAddSeats(event, seats);
      setSeatsText('');
    });
  }

  function handleConfirmDelete() {
    void run(async () => {
      await onDelete(event);
      setIsConfirmingDelete(false);
    });
  }

  return (
    <li className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-xs text-slate-400">{event.code}</span>
          {hasStarted && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
              Started
            </span>
          )}
        </div>
        <p className="truncate font-semibold text-slate-900">{event.name}</p>
        <p className="text-sm text-slate-500">
          {formatDateTime(event.startsAt)} · {event.venue}
        </p>
        <p className="text-sm text-slate-700">
          {formatPrice(event.ticketPricePaise)} · <strong>{event.seatsAvailable}</strong> seats available
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <form onSubmit={handleAddSeats} className="flex items-end gap-2" noValidate>
          <div className="w-28">
            <label htmlFor={seatsInputId} className="label">
              Seats to add
            </label>
            <input
              id={seatsInputId}
              type="number"
              min={1}
              step={1}
              className="input"
              value={seatsText}
              onChange={(change) => setSeatsText(change.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={!canAddSeats}>
            Add seats
          </button>
        </form>

        <button type="button" className="btn btn-secondary" onClick={() => onEdit(event)} disabled={isBusy}>
          Edit
        </button>

        {isConfirmingDelete ? (
          <>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete} disabled={isBusy}>
              Confirm delete
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsConfirmingDelete(false)}
              disabled={isBusy}
            >
              Keep
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={isBusy}
          >
            Delete
          </button>
        )}
      </div>
    </li>
  );
}
