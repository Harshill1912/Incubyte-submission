import { useCallback } from 'react';
import { eventsApi } from '../api/events';
import type { EventItem, EventSearch } from '../api/types';
import { useAsyncData } from './useAsyncData';

const NO_EVENTS: EventItem[] = [];

/** Upcoming events when no criteria are given, otherwise the search results. */
export function useEvents(criteria: EventSearch) {
  const load = useCallback(
    () => (Object.keys(criteria).length === 0 ? eventsApi.listUpcoming() : eventsApi.search(criteria)),
    [criteria],
  );
  const { data, ...rest } = useAsyncData(load, NO_EVENTS);
  return { events: data, ...rest };
}
