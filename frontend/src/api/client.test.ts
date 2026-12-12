import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { authStorage } from './auth-storage';
import { ApiError, apiRequest } from './client';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('apiRequest', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('calls the backend under /api and returns the JSON body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { events: [] }));

    const result = await apiRequest('/events');

    expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.objectContaining({ method: 'GET' }));
    expect(result).toEqual({ events: [] });
  });

  it('sends the saved login token as a Bearer header', async () => {
    authStorage.save({ token: 'my-token', user: { id: 'u1', name: 'Asha', email: 'a@example.com', role: 'user' } });
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiRequest('/bookings/me');

    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ Authorization: 'Bearer my-token' });
  });

  it('sends no Authorization header when nobody is logged in', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiRequest('/events');

    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
  });

  it('sends a body as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { booking: {} }));

    await apiRequest('/events/e1/book', { method: 'POST', body: { tickets: 2 } });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"tickets":2}');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
  });

  it('adds query parameters and leaves out empty ones', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { events: [] }));

    await apiRequest('/events/search', { query: { name: 'rock fest', venue: '', category: undefined, minPricePaise: 0 } });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock+fest&minPricePaise=0');
  });

  it('turns an error response into an ApiError with the code and message from the backend', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { error: { code: 'INSUFFICIENT_SEATS', message: 'Cannot book 4 ticket(s): only 3 seat(s) available.' } }),
    );

    const error = await apiRequest('/events/e1/book', { method: 'POST', body: { tickets: 4 } }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_SEATS',
      message: 'Cannot book 4 ticket(s): only 3 seat(s) available.',
    });
  });

  it('returns nothing for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(apiRequest('/events/e1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('reports a friendly error when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiRequest('/events')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('tells the app when the login is no longer valid', async () => {
    authStorage.save({ token: 'expired', user: { id: 'u1', name: 'Asha', email: 'a@example.com', role: 'user' } });
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue.' } }));
    const listener = vi.fn();
    window.addEventListener('auth:expired', listener);

    await apiRequest('/events').catch(() => undefined);

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('auth:expired', listener);
  });
});
