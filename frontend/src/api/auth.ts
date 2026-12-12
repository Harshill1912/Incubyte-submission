import { apiRequest } from './client';
import type { AuthResult } from './types';

export const authApi = {
  register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    return apiRequest<AuthResult>('/auth/register', { method: 'POST', body: input });
  },

  login(input: { email: string; password: string }): Promise<AuthResult> {
    return apiRequest<AuthResult>('/auth/login', { method: 'POST', body: input });
  },
};
