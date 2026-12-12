import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { authStorage } from '../api/auth-storage';
import type { User } from '../api/types';
import { AuthProvider } from '../auth/AuthContext';

interface Options {
  /** The URL the test starts on. */
  route?: string;
  /** The path pattern the page under test is mounted at. */
  path?: string;
  /** When given, the test starts with this user already logged in. */
  loggedInAs?: User;
}

/**
 * Renders a page the way the real app does: inside the router and the auth provider.
 * Other routes render a short marker text so tests can check where the app navigated to.
 */
export function renderPage(page: ReactElement, { route = '/', path = route, loggedInAs }: Options = {}) {
  if (loggedInAs) authStorage.save({ user: loggedInAs, token: 'test-token' });

  const markers: Record<string, string> = {
    '/': 'Events page',
    '/login': 'Login page',
    '/register': 'Register page',
    '/bookings': 'Bookings page',
    '/admin': 'Admin page',
  };

  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <Routes>
          <Route path={path} element={page} />
          {Object.entries(markers)
            .filter(([markerPath]) => markerPath !== path)
            .map(([markerPath, text]) => (
              <Route key={markerPath} path={markerPath} element={<p>{text}</p>} />
            ))}
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
  return { user: userEvent.setup() };
}
