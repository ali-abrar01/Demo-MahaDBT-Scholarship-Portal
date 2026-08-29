import { Response } from 'express';

export function ok(res: Response, data: unknown, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

export function created(res: Response, data: unknown, message = 'Created') {
  return ok(res, data, message, 201);
}

/** Sequential-ish demo identifiers: MDBT-2025-000123 / GRV-2025-000045 */
export function makeReference(prefix: string): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 900000 + 100000);
  return `${prefix}-${year}-${random}`;
}
