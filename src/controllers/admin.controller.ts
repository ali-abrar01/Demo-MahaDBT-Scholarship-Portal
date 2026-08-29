import { Request, Response } from 'express';
import * as applicationService from '../services/application.service';
import * as grievanceService from '../services/grievance.service';
import * as documentService from '../services/document.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ok } from '../utils/http';

/* ------------------------------ applications ------------------------------ */

export const listApplications = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.adminList(req.query as never)),
);

export const applicationDetail = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.adminGet(req.params.id)),
);

export const changeStatus = asyncHandler(async (req: Request, res: Response) =>
  ok(
    res,
    await applicationService.adminChangeStatus(req.user!.id, req.params.id, req.body),
    `Status updated to ${req.body.status}`,
  ),
);

export const addRemark = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.adminAddRemark(req.user!.id, req.params.id, req.body.remarks), 'Remark added'),
);

export const stats = asyncHandler(async (_req: Request, res: Response) =>
  ok(res, await applicationService.adminStats()),
);

/* -------------------------------- documents ------------------------------- */

export const listDocuments = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await documentService.listDocuments(req.user!.id, req.params.id, true)),
);

export const verifyDocument = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await documentService.verifyDocument(req.params.documentId, req.body), 'Document verification updated'),
);

/* ------------------------------- grievances ------------------------------- */

export const listGrievances = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await grievanceService.adminList(req.query as never)),
);

export const grievanceDetail = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await grievanceService.adminGet(req.params.id)),
);

export const updateGrievance = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await grievanceService.adminUpdate(req.params.id, req.body), 'Grievance updated'),
);
