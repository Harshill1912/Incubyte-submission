import { useState } from 'react';
import { bookingsApi } from '../api/bookings';
import { errorMessage } from '../api/client';
import type { EventItem, EventSearch } from '../api/types';
import { Alert } from '../components/Alert';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { Spinner } from '../components/Spinner';
import { useEvents } from '../hooks/useEvents';
import { useNow } from '../hooks/useNow';
import { formatPrice } from '../lib/format';

interface Notice {
  kind: 'success' | 'error';
  text: string;
}

/** The homepage: search filters on top, then the grid of events with their Book buttons. */
export function EventsPage() {
  const [criteria, setCriteria] = useState<EventSearch>({});
  const { events, isLoading, error, reload } = useEvents(criteria);
  const [notice, setNotice] = useState<Notice | null>(null);
  const now = useNow();
  const isSearching = Object.keys(criteria).length > 0;

  async function handleBook(event: EventItem, tickets: number) {
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      setNotice({
        kind: 'success',
        text: `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}. Total paid: ${formatPrice(booking.totalPricePaise)}.`,
      });
    } catch (caught) {
      setNotice({ kind: 'error', text: errorMessage(caught) });
    }
    // Refresh either way so the seat counts on screen are the real ones.
    await reload();
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isSearching ? 'Search results' : 'Upcoming events'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Find something you love and grab your seats before they are gone.</p>
      </header>

      <SearchFilters onSearch={setCriteria} />

      {notice && (
        <Alert kind={notice.kind} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert kind="error">{error}</Alert>}

      {isLoading && events.length === 0 ? (
        <Spinner label="Loading events…" />
      ) : events.length === 0 && !error ? (
        <EmptyState icon="🔍" title="No events found">
          {isSearching ? 'Try different filters or clear the search.' : 'Please check back soon.'}
        </EmptyState>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {events.length} {events.length === 1 ? 'event' : 'events'} found
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} now={now} onBook={handleBook} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
