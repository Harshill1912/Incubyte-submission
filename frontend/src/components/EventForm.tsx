import { type FormEvent, useState } from 'react';
import { errorMessage } from '../api/client';
import { EVENT_CATEGORIES, type EventCategory, type EventInput, type EventItem } from '../api/types';
import { paiseToRupees, rupeesToPaise, toDateTimeLocalValue } from '../lib/format';
import { Alert } from './Alert';

interface EventFormProps {
  /** When given, the form edits this event; otherwise it creates a new one. */
  initial?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onCancel?: () => void;
}

interface Fields {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: string;
  seats: string;
}

function toFields(event?: EventItem): Fields {
  return {
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    startsAt: event ? toDateTimeLocalValue(event.startsAt) : '',
    price: event ? paiseToRupees(event.ticketPricePaise) : '',
    seats: '',
  };
}

/** The admin form used both to add an event and to edit one. */
export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const isEditing = initial !== undefined;
  const [fields, setFields] = useState<Fields>(() => toFields(initial));
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field: keyof Fields) => (change: { target: { value: string } }) =>
    setFields((current) => ({ ...current, [field]: change.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = toInput(fields, isEditing);
    if (typeof input === 'string') {
      setError(input);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(input);
      if (!isEditing) setFields(toFields());
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <Alert kind="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="event-code" className="label">
            Event code
          </label>
          <input
            id="event-code"
            className="input uppercase"
            placeholder="ROCK-26"
            value={fields.code}
            onChange={update('code')}
          />
        </div>
        <div>
          <label htmlFor="event-name" className="label">
            Name
          </label>
          <input id="event-name" className="input" value={fields.name} onChange={update('name')} />
        </div>
        <div>
          <label htmlFor="event-venue" className="label">
            Venue
          </label>
          <input id="event-venue" className="input" value={fields.venue} onChange={update('venue')} />
        </div>
        <div>
          <label htmlFor="event-category" className="label">
            Category
          </label>
          <select
            id="event-category"
            className="input capitalize"
            value={fields.category}
            onChange={update('category')}
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="event-starts-at" className="label">
            Date and time
          </label>
          <input
            id="event-starts-at"
            type="datetime-local"
            className="input"
            value={fields.startsAt}
            onChange={update('startsAt')}
          />
        </div>
        <div>
          <label htmlFor="event-price" className="label">
            Ticket price (₹)
          </label>
          <input
            id="event-price"
            type="number"
            min={0}
            step="0.01"
            className="input"
            value={fields.price}
            onChange={update('price')}
          />
        </div>
        {!isEditing && (
          <div>
            <label htmlFor="event-seats" className="label">
              Seats available
            </label>
            <input
              id="event-seats"
              type="number"
              min={0}
              step={1}
              className="input"
              value={fields.seats}
              onChange={update('seats')}
            />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isEditing ? 'Save changes' : 'Add event'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

/** Turns the typed text into what the API expects, or returns a message about what is wrong. */
function toInput(fields: Fields, isEditing: boolean): EventInput | string {
  const code = fields.code.trim().toUpperCase();
  const name = fields.name.trim();
  const venue = fields.venue.trim();
  const isMissingSeats = !isEditing && fields.seats.trim() === '';
  if (!code || !name || !venue || !fields.startsAt || fields.price.trim() === '' || isMissingSeats) {
    return 'Please fill in every field.';
  }

  const startsAt = new Date(fields.startsAt);
  if (Number.isNaN(startsAt.getTime())) return 'Please enter a valid date and time.';

  const ticketPricePaise = rupeesToPaise(fields.price);
  if (ticketPricePaise === null) return 'Ticket price must be 0 or more.';

  const input: EventInput = {
    code,
    name,
    venue,
    category: fields.category,
    startsAt: startsAt.toISOString(),
    ticketPricePaise,
  };
  if (isEditing) return input;

  const seatsAvailable = Number(fields.seats);
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    return 'Seats available must be a whole number of 0 or more.';
  }
  return { ...input, seatsAvailable };
}
