import { Request, Response } from 'express';
import * as grievanceService from '../services/grievance.service';
import * as notificationService from '../services/notification.service';
import * as dashboardService from '../services/dashboard.service';
import { asyncHandler } from '../utils/asyncHandler';
import { created, ok } from '../utils/http';

/* ------------------------------- grievances ------------------------------- */

export const createGrievance = asyncHandler(async (req: Request, res: Response) =>
  created(res, await grievanceService.createGrievance(req.user!.id, req.body), 'Grievance registered'),
);

export const listGrievances = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await grievanceService.listOwn(req.user!.id, req.query as never)),
);

export const grievanceDetail = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await grievanceService.getOwn(req.user!.id, req.params.id)),
);

/* ------------------------------ notifications ----------------------------- */

export const listNotifications = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await notificationService.listNotifications(req.user!.id, req.query.unread === 'true')),
);

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await notificationService.markRead(req.user!.id, req.params.id), 'Notification marked as read'),
);

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await notificationService.markAllRead(req.user!.id), 'All notifications marked as read'),
);

/* -------------------------------- dashboard ------------------------------- */

export const dashboard = asyncHandler(async (req: Request, res: Response) =>
  ok(res, await dashboardService.citizenDashboard(req.user!.id)),
);
