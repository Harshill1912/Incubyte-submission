import cors from 'cors';
import express, { Express } from 'express';
import { AuthService } from '../services/auth-service';
import { AuthController } from './controllers/auth-controller';
import { errorHandler } from './error-handler';
import { HttpError } from './http-error';
import { createAuthRouter } from './routes/auth-routes';

export interface AppDependencies {
  authService: AuthService;
  corsOrigin: string;
}

/** Builds the Express app from ready-made services. Nothing here creates its own dependencies. */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.use(cors({ origin: deps.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(new AuthController(deps.authService)));

  app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found.')));
  app.use(errorHandler);
  return app;
}
