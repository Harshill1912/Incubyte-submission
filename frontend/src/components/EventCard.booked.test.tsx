import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { anEvent, NOW } from '../test/factories';
import { EventCard } from './EventCard';

describe('EventCard booking confirmation', () => {
  it('shows a "Booked" confirmation on the card when the booking succeeds', async () => {
    const user = userEvent.setup();
    render(<EventCard event={anEvent()} now={NOW} onBook={vi.fn().mockResolvedValue(true)} />);

    await user.click(screen.getByRole('button', { name: 'Book' }));

    expect(await screen.findByText('Booked!')).toBeInTheDocument();
  });

  it('shows no confirmation when the booking fails', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn().mockResolvedValue(false);
    render(<EventCard event={anEvent()} now={NOW} onBook={onBook} />);

    await user.click(screen.getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalled();
    expect(screen.queryByText('Booked!')).not.toBeInTheDocument();
  });
});
