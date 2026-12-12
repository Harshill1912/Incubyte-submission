import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { authApi } from '../api/auth';
import { authStorage } from '../api/auth-storage';
import { ApiError } from '../api/client';
import { aUser } from '../test/factories';
import { renderPage } from '../test/render';
import { LoginPage } from './LoginPage';

vi.mock('../api/auth');

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(authApi.login).mockReset();
  });

  async function fillAndSubmit(user: ReturnType<typeof renderPage>['user']) {
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'password-123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
  }

  it('logs the user in and opens the events page', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: aUser(), token: 'token-123' });
    const { user } = renderPage(<LoginPage />, { route: '/login' });

    await fillAndSubmit(user);

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'password-123' });
    expect(authStorage.load()?.token).toBe('token-123');
  });

  it('shows the error from the server and stays on the page', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.'),
    );
    const { user } = renderPage(<LoginPage />, { route: '/login' });

    await fillAndSubmit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is incorrect.');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
    expect(authStorage.load()).toBeNull();
  });

  it('links to the registration page', () => {
    renderPage(<LoginPage />, { route: '/login' });

    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });
});
