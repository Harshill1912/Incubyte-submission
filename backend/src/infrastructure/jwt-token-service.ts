import jwt from 'jsonwebtoken';
import { AuthTokenPayload, TokenService } from '../services/ports/token-service';

/** Issues and checks signed JSON Web Tokens. */
export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresInSeconds: number,
  ) {}

  issue(payload: AuthTokenPayload): string {
    return jwt.sign({ userId: payload.userId, role: payload.role }, this.secret, {
      expiresIn: this.expiresInSeconds,
    });
  }

  verify(token: string): AuthTokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded === 'string' || typeof decoded.userId !== 'string') return null;
      if (decoded.role !== 'user' && decoded.role !== 'admin') return null;
      return { userId: decoded.userId, role: decoded.role };
    } catch {
      // Invalid signature, malformed token or expired token.
      return null;
    }
  }
}
