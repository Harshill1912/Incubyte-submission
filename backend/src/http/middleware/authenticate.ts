import { Request, RequestHandler } from 'express';
import { AuthTokenPayload, TokenService } from '../../services/ports/token-service';
import { HttpError } from '../http-error';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware once the token has been checked. */
      auth?: AuthTokenPayload;
    }
  }
}

/** Requires a valid "Authorization: Bearer <token>" header and remembers who is calling. */
export function createAuthenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    const payload = scheme === 'Bearer' && token ? tokens.verify(token) : null;

    if (!payload) {
      next(new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue.'));
      return;
    }
    req.auth = payload;
    next();
  };
}

/** The logged-in caller. Only use on routes that run after the authenticate middleware. */
export function currentUser(req: Request): AuthTokenPayload {
  if (!req.auth) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  }
  return req.auth;
}
