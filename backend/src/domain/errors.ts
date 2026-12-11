/**
 * Base class for every business-rule failure.
 * The `code` is a stable, machine-readable name; the HTTP layer maps it to a status code.
 * Services throw these errors and know nothing about HTTP.
 */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class EmailAlreadyRegisteredError extends DomainError {
  constructor(email: string) {
    super('EMAIL_ALREADY_REGISTERED', `The email ${email} is already registered.`);
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'The email or password is incorrect.');
  }
}

export class EventCodeTakenError extends DomainError {
  constructor(code: string) {
    super('EVENT_CODE_TAKEN', `An event with the code ${code} already exists.`);
  }
}

export class EventNotFoundError extends DomainError {
  constructor() {
    super('EVENT_NOT_FOUND', 'Event not found.');
  }
}

export class InvalidSeatCountError extends DomainError {
  constructor() {
    super('INVALID_SEAT_COUNT', 'Seats to add must be a whole number of at least 1.');
  }
}

export class InsufficientSeatsError extends DomainError {
  constructor(requested: number, available: number) {
    super('INSUFFICIENT_SEATS', `Cannot book ${requested} ticket(s): only ${available} seat(s) available.`);
  }
}

export class InvalidTicketCountError extends DomainError {
  constructor() {
    super('INVALID_TICKET_COUNT', 'The number of tickets must be a whole number of at least 1.');
  }
}

export class EventAlreadyStartedError extends DomainError {
  constructor() {
    super('EVENT_ALREADY_STARTED', 'This event has already started.');
  }
}

export class BookingNotFoundError extends DomainError {
  constructor() {
    super('BOOKING_NOT_FOUND', 'Booking not found.');
  }
}

export class NotBookingOwnerError extends DomainError {
  constructor() {
    super('NOT_BOOKING_OWNER', 'Only the user who made a booking can cancel it.');
  }
}

export class BookingAlreadyCancelledError extends DomainError {
  constructor() {
    super('BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled.');
  }
}

export class EventHasBookingsError extends DomainError {
  constructor() {
    super('EVENT_HAS_BOOKINGS', 'This event has bookings and cannot be deleted.');
  }
}
