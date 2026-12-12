import { Request, Response } from 'express';
import { AuthService } from '../../services/auth-service';
import { loginSchema, registerSchema } from '../schemas/auth-schemas';
import { parse } from '../validation';

/** Translates HTTP requests into AuthService calls. Contains no business rules. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = parse(registerSchema, req.body);
    res.status(201).json(await this.auth.register(input));
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = parse(loginSchema, req.body);
    res.status(200).json(await this.auth.login(input));
  };
}
