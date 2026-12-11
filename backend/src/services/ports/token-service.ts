import { Role } from '../../domain/user';

/** The information carried inside a login token. */
export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

/** What the services need from a token library (implemented with JWT). */
export interface TokenService {
  issue(payload: AuthTokenPayload): string;
  /** Returns the payload, or null when the token is invalid or expired. */
  verify(token: string): AuthTokenPayload | null;
}
