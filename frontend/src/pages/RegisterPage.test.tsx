import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { authApi } from '../api/auth';
import { authStorage } from '../api/auth-storage';
import { ApiError } from '../api/client';
import { aUser } from '../test/factories';
import { renderPage } from '../test/render';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/auth');

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.mocked(authApi.register).mockReset();
  });

  async function fillAndSubmit(user: ReturnType<typeof renderPage>['user'], password = 'password-123') {
    await user.type(screen.getByLabelText('Name'), 'Asha');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));
  }

  it('registers the user, logs them in and opens the events page', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ user: aUser(), token: 'token-123' });
    const { user } = renderPage(<RegisterPage />, { route: '/register' });

    await fillAndSubmit(user);

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'password-123',
    });
    expect(authStorage.load()?.user.name).toBe('Asha');
  });

  it('asks for a longer password without calling the server', async () => {
    const { user } = renderPage(<RegisterPage />, { route: '/register' });

    await fillAndSubmit(user, 'short');

    expect(await screen.findByRole('alert')).toHaveTextContent('Password must be at least 8 characters.');
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('shows the error from the server, e.g. when the email is taken', async () => {
    vi.mocked(authApi.register).mockRejectedValue(
      new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'The email asha@example.com is already registered.'),
    );
    const { user } = renderPage(<RegisterPage />, { route: '/register' });

    await fillAndSubmit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('The email asha@example.com is already registered.');
  });
});
