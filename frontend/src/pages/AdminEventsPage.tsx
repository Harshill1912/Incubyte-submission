import { useCallback, useState } from 'react';
import { errorMessage } from '../api/client';
import { eventsApi } from '../api/events';
import type { EventInput, EventItem } from '../api/types';
import { AdminEventRow } from '../components/AdminEventRow';
import { Alert } from '../components/Alert';
import { EmptyState } from '../components/EmptyState';
import { EventForm } from '../components/EventForm';
import { Spinner } from '../components/Spinner';
import { useAsyncData } from '../hooks/useAsyncData';
import { useNow } from '../hooks/useNow';

const NO_EVENTS: EventItem[] = [];

interface Notice {
  kind: 'success' | 'error';
  text: string;
}

/** Admin screen: add, edit and delete events, and add seats. */
export function AdminEventsPage() {
  // A search without criteria returns every event, including the ones that already started.
  const loadAllEvents = useCallback(() => eventsApi.search({}), []);
  const { data: events, isLoading, error, reload } = useAsyncData(loadAllEvents, NO_EVENTS);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const now = useNow();

  // Errors thrown by these two are shown by the form itself, next to the fields.
  async function handleCreate(input: EventInput) {
    await eventsApi.create(input);
    setNotice({ kind: 'success', text: 'Event added.' });
    await reload();
  }

  async function handleUpdate(input: EventInput) {
    if (!editing) return;
    await eventsApi.update(editing.id, input);
    setEditing(null);
    setNotice({ kind: 'success', text: 'Event updated.' });
    await reload();
  }

  /** Runs a row action and reports the result in the notice area. */
  async function runRowAction(action: () => Promise<unknown>, successText: string) {
    try {
      await action();
      setNotice({ kind: 'success', text: successText });
    } catch (caught) {
      setNotice({ kind: 'error', text: errorMessage(caught) });
    }
    await reload();
  }

  const handleDelete = (event: EventItem) =>
    runRowAction(() => eventsApi.remove(event.id), `${event.name} was deleted.`);

  const handleAddSeats = (event: EventItem, seats: number) =>
    runRowAction(
      () => eventsApi.addSeats(event.id, seats),
      `Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${event.name}.`,
    );

  function handleEdit(event: EventItem) {
    setEditing(event);
    setNotice(null);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Manage events</h1>
        <p className="mt-1 text-sm text-slate-500">Add new events, update details, add seats or remove events.</p>
      </header>

      <section className="card p-5" aria-labelledby="event-form-title">
        <h2 id="event-form-title" className="mb-4 text-lg font-bold text-slate-900">
          {editing ? `Edit ${editing.code}` : 'Add a new event'}
        </h2>
        {editing ? (
          <EventForm key={editing.id} initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />
        ) : (
          <EventForm key="new" onSubmit={handleCreate} />
        )}
      </section>

      {notice && (
        <Alert kind={notice.kind} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert kind="error">{error}</Alert>}

      <section aria-labelledby="all-events-title">
        <h2 id="all-events-title" className="mb-3 text-lg font-bold text-slate-900">
          All events
        </h2>
        {isLoading && events.length === 0 ? (
          <Spinner label="Loading events…" />
        ) : events.length === 0 && !error ? (
          <EmptyState icon="📭" title="No events yet">
            Add your first event with the form above.
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {events.map((event) => (
              <AdminEventRow
                key={event.id}
                event={event}
                hasStarted={new Date(event.startsAt).getTime() <= now.getTime()}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onAddSeats={handleAddSeats}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
