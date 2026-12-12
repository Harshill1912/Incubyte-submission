import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookings';
import { errorMessage } from '../api/client';
import type { Booking } from '../api/types';
import { Alert } from '../components/Alert';
import { BookingCard } from '../components/BookingCard';
import { EmptyState } from '../components/EmptyState';
import { Spinner } from '../components/Spinner';
import { useAsyncData } from '../hooks/useAsyncData';
import { useNow } from '../hooks/useNow';

const NO_BOOKINGS: Booking[] = [];

interface Notice {
  kind: 'success' | 'error';
  text: string;
}

/** Lists the logged-in user's bookings and lets them cancel the ones that can still be cancelled. */
export function MyBookingsPage() {
  const { data: bookings, isLoading, error, reload } = useAsyncData(bookingsApi.listMine, NO_BOOKINGS);
  const [notice, setNotice] = useState<Notice | null>(null);
  const now = useNow();

  async function handleCancel(booking: Booking) {
    try {
      await bookingsApi.cancel(booking.id);
      setNotice({
        kind: 'success',
        text: `Booking cancelled. ${booking.tickets} ${booking.tickets === 1 ? 'ticket was' : 'tickets were'} returned.`,
      });
    } catch (caught) {
      setNotice({ kind: 'error', text: errorMessage(caught) });
    }
    await reload();
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500">You can cancel a booking any time before its event starts.</p>
      </header>

      {notice && (
        <Alert kind={notice.kind} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert kind="error">{error}</Alert>}

      {isLoading && bookings.length === 0 ? (
        <Spinner label="Loading your bookings…" />
      ) : bookings.length === 0 && !error ? (
        <EmptyState icon="🎟️" title="No bookings yet">
          <Link to="/" className="font-semibold text-indigo-600 hover:underline">
            Browse events
          </Link>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} now={now} onCancel={handleCancel} />
          ))}
        </div>
      )}
    </div>
  );
}
