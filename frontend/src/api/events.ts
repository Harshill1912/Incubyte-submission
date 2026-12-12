import { apiRequest } from './client';
import type { EventInput, EventItem, EventSearch } from './types';

export const eventsApi = {
  async listUpcoming(): Promise<EventItem[]> {
    return (await apiRequest<{ events: EventItem[] }>('/events')).events;
  },

  async search(criteria: EventSearch): Promise<EventItem[]> {
    return (await apiRequest<{ events: EventItem[] }>('/events/search', { query: { ...criteria } })).events;
  },

  async create(input: EventInput): Promise<EventItem> {
    return (await apiRequest<{ event: EventItem }>('/events', { method: 'POST', body: input })).event;
  },

  async update(id: string, input: EventInput): Promise<EventItem> {
    const { seatsAvailable: _seats, ...details } = input;
    return (await apiRequest<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body: details })).event;
  },

  remove(id: string): Promise<void> {
    return apiRequest(`/events/${id}`, { method: 'DELETE' });
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    return (await apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } })).event;
  },
};
