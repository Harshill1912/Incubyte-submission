import { apiRequest } from './client';
import type { Booking } from './types';

export const bookingsApi = {
  async book(eventId: string, tickets: number): Promise<Booking> {
    return (await apiRequest<{ booking: Booking }>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } })).booking;
  },

  async listMine(): Promise<Booking[]> {
    return (await apiRequest<{ bookings: Booking[] }>('/bookings/me')).bookings;
  },

  async cancel(bookingId: string): Promise<Booking> {
    return (await apiRequest<{ booking: Booking }>(`/bookings/${bookingId}/cancel`, { method: 'POST' })).booking;
  },
};
