import { ErrorRequestHandler } from 'express';
import { DomainError } from '../domain/errors';
import { HttpError } from './http-error';

/**
 * The one place that knows which HTTP status belongs to which business error.
 * Services throw DomainErrors with a code; this table turns the code into a status.
 */
const STATUS_BY_DOMAIN_CODE: Record<string, number> = {
  EMAIL_ALREADY_REGISTERED: 409,
  INVALID_CREDENTIALS: 401,
  EVENT_CODE_TAKEN: 409,
  EVENT_NOT_FOUND: 404,
  EVENT_HAS_BOOKINGS: 409,
  INVALID_SEAT_COUNT: 400,
  INVALID_TICKET_COUNT: 400,
  INSUFFICIENT_SEATS: 409,
  EVENT_ALREADY_STARTED: 409,
  BOOKING_NOT_FOUND: 404,
  NOT_BOOKING_OWNER: 403,
  BOOKING_ALREADY_CANCELLED: 409,
};

export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** Every error response has the same shape: { error: { code, message, details? } }. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof DomainError) {
    const status = STATUS_BY_DOMAIN_CODE[error.code] ?? 400;
    res.status(status).json(body(error.code, error.message));
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json(body(error.code, error.message, error.details));
    return;
  }

  if (isBodyParseError(error)) {
    res.status(400).json(body('INVALID_JSON', 'The request body is not valid JSON.'));
    return;
  }

  // Anything else is a bug or an outage: log it, but never leak details to the client.
  console.error(error);
  res.status(500).json(body('INTERNAL_ERROR', 'Something went wrong. Please try again.'));
};

function body(code: string, message: string, details?: unknown): ErrorBody {
  return { error: { code, message, ...(details === undefined ? {} : { details }) } };
}

function isBodyParseError(error: unknown): boolean {
  return error instanceof SyntaxError && (error as { type?: string }).type === 'entity.parse.failed';
}
