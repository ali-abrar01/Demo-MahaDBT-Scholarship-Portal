import { Request, Response } from 'express';
import * as profileService from '../services/profile.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/http';

export const get = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await profileService.getProfile(req.user!.id)),
);

export const upsert = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await profileService.upsertProfile(req.user!.id, req.body), 'Profile saved'),
);

export const patch = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await profileService.patchProfile(req.user!.id, req.body), 'Profile updated'),
);

export const completeness = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await profileService.getCompleteness(req.user!.id)),
);
