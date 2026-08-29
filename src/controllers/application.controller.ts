import { Request, Response } from 'express';
import * as applicationService from '../services/application.service';
import * as documentService from '../services/document.service';
import { asyncHandler } from '../utils/asyncHandler';
import { created, ok } from '../utils/http';

export const createDraft = asyncHandler(async (req: Request, res: Response) =>
  created(res, await applicationService.createDraft(req.user!.id, req.body), 'Draft application created'),
);

export const updateDraft = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.updateDraft(req.user!.id, req.params.id, req.body), 'Draft updated'),
);

export const submit = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.submit(req.user!.id, req.params.id), 'Application submitted'),
);

export const list = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.listForUser(req.user!.id, req.query as never)),
);

export const detail = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.getForUser(req.user!.id, req.params.id)),
);

export const remove = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.deleteDraft(req.user!.id, req.params.id), 'Draft deleted'),
);

export const track = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await applicationService.trackByNumber(req.params.applicationNo)),
);

export const timeline = asyncHandler(async (req: Request, res: Response) => {
  const application = await applicationService.getForUser(req.user!.id, req.params.id);
  return ok(res, {
    applicationNo: application.applicationNo,
    currentStatus: application.status,
    timeline: application.statusHistory,
  });
});

/* -------------------------------- documents ------------------------------- */

export const addDocument = asyncHandler(async (req: Request, res: Response) =>
  created(res, await documentService.addDocument(req.user!.id, req.params.id, req.body), 'Document attached'),
);

export const listDocuments = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await documentService.listDocuments(req.user!.id, req.params.id)),
);

export const removeDocument = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await documentService.deleteDocument(req.user!.id, req.params.documentId), 'Document removed'),
);
