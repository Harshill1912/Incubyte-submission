/** Source of the current time. Injected so tests can control "now". */
export interface Clock {
  now(): Date;
}
