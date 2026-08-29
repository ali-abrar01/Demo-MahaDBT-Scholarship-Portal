import { Request, Response } from 'express';
import * as schemeService from '../services/scheme.service';
import * as eligibilityService from '../services/eligibility.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/http';

export const list = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await schemeService.listSchemes(req.query as never)),
);

export const departments = asyncHandler(async (_req: Request, res: Response) =>
  ok(res, await schemeService.listDepartments()),
);

export const detail = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await schemeService.getScheme(req.params.id)),
);

/** Eligible schemes for the logged-in citizen. `?all=true` also returns non-matches with reasons. */
export const eligible = asyncHandler(async (req: Request, res: Response) => {
  const onlyEligible = req.query.all !== 'true';
  return ok(res, await eligibilityService.evaluateForUser(req.user!.id, onlyEligible));
});
