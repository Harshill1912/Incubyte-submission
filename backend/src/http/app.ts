import cors from 'cors';
import express, { Express } from 'express';
import { AuthService } from '../services/auth-service';
import { EventService } from '../services/event-service';
import { TokenService } from '../services/ports/token-service';
import { AuthController } from './controllers/auth-controller';
import { EventController } from './controllers/event-controller';
import { errorHandler } from './error-handler';
import { HttpError } from './http-error';
import { createAuthenticate } from './middleware/authenticate';
import { createAuthRouter } from './routes/auth-routes';
import { createEventRouter } from './routes/event-routes';

export interface AppDependencies {
  authService: AuthService;
  eventService: EventService;
  tokenService: TokenService;
  corsOrigin: string;
}

/** Builds the Express app from ready-made services. Nothing here creates its own dependencies. */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  const authenticate = createAuthenticate(deps.tokenService);

  app.use(cors({ origin: deps.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(new AuthController(deps.authService)));
  app.use('/api/events', authenticate, createEventRouter(new EventController(deps.eventService)));

  app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found.')));
  app.use(errorHandler);
  return app;
}
