import { type FormEvent, useState } from 'react';
import { EVENT_CATEGORIES, type EventCategory, type EventSearch } from '../api/types';
import { rupeesToPaise } from '../lib/format';
import { Alert } from './Alert';

const EMPTY_FIELDS = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' };

/** The search form above the event list. It only collects criteria; the page does the searching. */
export function SearchFilters({ onSearch }: { onSearch: (criteria: EventSearch) => void }) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [error, setError] = useState<string | null>(null);

  const update = (field: keyof typeof EMPTY_FIELDS) => (change: { target: { value: string } }) =>
    setFields((current) => ({ ...current, [field]: change.target.value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = toCriteria(fields);
    if (typeof result === 'string') {
      setError(result);
      return;
    }
    setError(null);
    onSearch(result);
  }

  function handleClear() {
    setFields(EMPTY_FIELDS);
    setError(null);
    onSearch({});
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 sm:p-5" aria-label="Search events" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="label">Event name</label>
          <input id="filter-name" className="input" placeholder="e.g. Rock Fest" value={fields.name} onChange={update('name')} />
        </div>
        <div>
          <label htmlFor="filter-venue" className="label">Venue</label>
          <input id="filter-venue" className="input" placeholder="e.g. Town Hall" value={fields.venue} onChange={update('venue')} />
        </div>
        <div>
          <label htmlFor="filter-category" className="label">Category</label>
          <select id="filter-category" className="input capitalize" value={fields.category} onChange={update('category')}>
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="filter-min-price" className="label">Min price (₹)</label>
            <input id="filter-min-price" type="number" min={0} step="0.01" className="input" value={fields.minPrice} onChange={update('minPrice')} />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="label">Max price (₹)</label>
            <input id="filter-max-price" type="number" min={0} step="0.01" className="input" value={fields.maxPrice} onChange={update('maxPrice')} />
          </div>
        </div>
        <div>
          <label htmlFor="filter-date-from" className="label">From date</label>
          <input id="filter-date-from" type="date" className="input" value={fields.dateFrom} onChange={update('dateFrom')} />
        </div>
        <div>
          <label htmlFor="filter-date-to" className="label">To date</label>
          <input id="filter-date-to" type="date" className="input" value={fields.dateTo} onChange={update('dateTo')} />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button type="submit" className="btn btn-primary flex-1 sm:flex-none sm:px-8">Search</button>
          <button type="button" className="btn btn-secondary" onClick={handleClear}>Clear</button>
        </div>
      </div>
      {error && (
        <div className="mt-3">
          <Alert kind="error">{error}</Alert>
        </div>
      )}
    </form>
  );
}

/** Builds the search criteria from the form fields, or returns a message when they contradict. */
function toCriteria(fields: typeof EMPTY_FIELDS): EventSearch | string {
  const criteria: EventSearch = {};
  if (fields.name.trim()) criteria.name = fields.name.trim();
  if (fields.venue.trim()) criteria.venue = fields.venue.trim();
  if (fields.category) criteria.category = fields.category as EventCategory;

  // A day picked in the form means that whole day in the visitor's time zone.
  if (fields.dateFrom) criteria.dateFrom = new Date(`${fields.dateFrom}T00:00:00.000`).toISOString();
  if (fields.dateTo) criteria.dateTo = new Date(`${fields.dateTo}T23:59:59.999`).toISOString();
  if (criteria.dateFrom && criteria.dateTo && criteria.dateTo < criteria.dateFrom) {
    return 'To date must not be before from date.';
  }

  const minPricePaise = rupeesToPaise(fields.minPrice);
  const maxPricePaise = rupeesToPaise(fields.maxPrice);
  if (minPricePaise !== null) criteria.minPricePaise = minPricePaise;
  if (maxPricePaise !== null) criteria.maxPricePaise = maxPricePaise;
  if (minPricePaise !== null && maxPricePaise !== null && maxPricePaise < minPricePaise) {
    return 'Max price must not be less than min price.';
  }

  return criteria;
}
