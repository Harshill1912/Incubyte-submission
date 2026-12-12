import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SearchFilters } from './SearchFilters';

describe('SearchFilters', () => {
  function setup() {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);
    return { onSearch, user: userEvent.setup() };
  }

  it('searches by name, venue and category', async () => {
    const { onSearch, user } = setup();

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.type(screen.getByLabelText('Venue'), 'arena');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith({ name: 'rock', venue: 'arena', category: 'concert' });
  });

  it('converts the price range from rupees to paise', async () => {
    const { onSearch, user } = setup();

    await user.type(screen.getByLabelText('Min price (₹)'), '100');
    await user.type(screen.getByLabelText('Max price (₹)'), '499.50');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith({ minPricePaise: 10_000, maxPricePaise: 49_950 });
  });

  it('turns the chosen days into a range from the start of the first to the end of the last', async () => {
    const { onSearch, user } = setup();

    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2027-01-10' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2027-01-12' } });
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith({
      dateFrom: new Date(2027, 0, 10, 0, 0, 0, 0).toISOString(),
      dateTo: new Date(2027, 0, 12, 23, 59, 59, 999).toISOString(),
    });
  });

  it('sends empty criteria when nothing is filled in', async () => {
    const { onSearch, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith({});
  });

  it('refuses a price range whose maximum is below its minimum', async () => {
    const { onSearch, user } = setup();

    await user.type(screen.getByLabelText('Min price (₹)'), '500');
    await user.type(screen.getByLabelText('Max price (₹)'), '100');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Max price must not be less than min price.');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('refuses a date range that ends before it starts', async () => {
    const { onSearch, user } = setup();

    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2027-01-12' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2027-01-10' } });
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent('To date must not be before from date.');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears every field and the search with Clear', async () => {
    const { onSearch, user } = setup();
    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByLabelText('Event name')).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith({});
  });
});
