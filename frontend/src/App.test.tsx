import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { authStorage } from './api/auth-storage';
import { bookingsApi } from './api/bookings';
import { eventsApi } from './api/events';
import App from './App';
import { aUser } from './test/factories';

vi.mock('./api/events');
vi.mock('./api/bookings');

describe('App navigation and access control', () => {
  beforeEach(() => {
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([]);
    vi.mocked(eventsApi.search).mockResolvedValue([]);
    vi.mocked(bookingsApi.listMine).mockResolvedValue([]);
  });

  function renderApp(route: string, role?: 'user' | 'admin') {
    if (role) authStorage.save({ user: aUser({ role, name: 'Asha' }), token: 'test-token' });
    render(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    );
    return userEvent.setup();
  }

  it('sends visitors who are not logged in to the login page', () => {
    renderApp('/');

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows the events page to a logged-in user', async () => {
    renderApp('/', 'user');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
  });

  it('hides the admin link from normal users and keeps them out of the admin page', async () => {
    renderApp('/admin', 'user');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('lets an admin open the admin page', async () => {
    const user = renderApp('/', 'admin');

    await user.click(screen.getByRole('link', { name: 'Admin' }));

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('opens My bookings from the navigation', async () => {
    const user = renderApp('/', 'user');

    await user.click(screen.getByRole('link', { name: 'My bookings' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
  });

  it('logs out and returns to the login page', async () => {
    const user = renderApp('/', 'user');

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(authStorage.load()).toBeNull();
  });

  it('sends a logged-in user away from the login page', async () => {
    renderApp('/login', 'user');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });

  it('logs the user out when the server says the login has expired', async () => {
    renderApp('/', 'user');
    await screen.findByRole('heading', { name: 'Upcoming events' });

    window.dispatchEvent(new Event('auth:expired'));

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });
});
