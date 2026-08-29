import { Request, Response } from 'express';
import { Role } from '@prisma/client';
import * as authService from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { created, ok } from '../utils/http';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  return created(res, result, 'Registration successful');
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  return ok(res, result, 'Login successful');
});

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body, Role.ADMIN);
  return ok(res, result, 'Admin login successful');
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.currentUser(req.user!.id);
  return ok(res, user);
});

/**
 * Stateless JWT: the server has no session to destroy, so logout is a client-side
 * token discard. Kept as an endpoint so the demo flow is complete.
 */
export const logout = asyncHandler(async (_req: Request, res: Response) =>
  ok(res, { loggedOut: true }, 'Logged out. Discard the token on the client.'),
);
