import { Clock } from '../services/ports/clock';

/** The real clock used in production. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
