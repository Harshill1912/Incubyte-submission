import { AuthTokenPayload, TokenService } from '../../src/services/ports/token-service';

/** Test double: the "token" is just the payload as JSON, so tests can read it back. */
export class FakeTokenService implements TokenService {
  issue(payload: AuthTokenPayload): string {
    return JSON.stringify(payload);
  }

  verify(token: string): AuthTokenPayload | null {
    try {
      return JSON.parse(token) as AuthTokenPayload;
    } catch {
      return null;
    }
  }
}
