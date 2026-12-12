import { PrismaClient } from '@prisma/client';
import { Express } from 'express';
import { createApp } from './http/app';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher';
import { JwtTokenService } from './infrastructure/jwt-token-service';
import { PrismaBookingRepository } from './infrastructure/prisma/prisma-booking-repository';
import { PrismaEventRepository } from './infrastructure/prisma/prisma-event-repository';
import { PrismaTransactionRunner } from './infrastructure/prisma/prisma-transaction-runner';
import { PrismaUserRepository } from './infrastructure/prisma/prisma-user-repository';
import { SystemClock } from './infrastructure/system-clock';
import { AuthService } from './services/auth-service';
import { BookingService } from './services/booking-service';
import { EventService } from './services/event-service';

export interface AppConfig {
  jwtSecret: string;
  jwtExpiresInSeconds: number;
  bcryptCost: number;
  corsOrigin: string;
}

/**
 * The composition root: the only place where concrete classes are chosen and wired together.
 * Everything else receives what it needs through its constructor.
 */
export function buildApplication(config: AppConfig, prisma: PrismaClient): Express {
  const clock = new SystemClock();
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtExpiresInSeconds);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);

  const authService = new AuthService(new PrismaUserRepository(prisma), passwordHasher, tokenService);
  const eventService = new EventService(new PrismaEventRepository(prisma), clock);
  const bookingService = new BookingService(
    new PrismaTransactionRunner(prisma),
    new PrismaBookingRepository(prisma),
    clock,
  );

  return createApp({ authService, eventService, bookingService, tokenService, corsOrigin: config.corsOrigin });
}
