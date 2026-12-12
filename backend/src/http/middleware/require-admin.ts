import { RequestHandler } from 'express';
import { HttpError } from '../http-error';

/** Lets only admins through. Must run after the authenticate middleware. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'admin') {
    next(new HttpError(403, 'FORBIDDEN', 'Only an admin can do this.'));
    return;
  }
  next();
};
