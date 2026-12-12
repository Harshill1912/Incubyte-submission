import { ZodType } from 'zod';
import { HttpError } from './http-error';

/**
 * Checks request data against a zod schema and returns the typed result.
 * On failure it throws a 400 with one entry per invalid field.
 */
export function parse<Output>(schema: ZodType<Output, any, any>, data: unknown): Output {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new HttpError(400, 'VALIDATION_ERROR', 'The request is not valid.', details);
  }
  return result.data;
}
