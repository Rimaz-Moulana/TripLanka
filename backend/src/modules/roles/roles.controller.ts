import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../common/response.js';
import { rolesService } from './roles.service.js';

export class RolesController {
  async listRoles(_req: Request, res: Response, next: NextFunction) {
    try {
      const roles = await rolesService.listRoles();
      return sendSuccess(res, roles);
    } catch (err) {
      return next(err);
    }
  }

  async listPermissions(_req: Request, res: Response, next: NextFunction) {
    try {
      const perms = await rolesService.listPermissions();
      return sendSuccess(res, perms);
    } catch (err) {
      return next(err);
    }
  }

  async createRole(req: Request, res: Response, next: NextFunction) {
    try {
      const role = await rolesService.createRole(req.body, req.user!.id);
      return sendSuccess(res, role, 201);
    } catch (err) {
      return next(err);
    }
  }

  async updateRole(req: Request, res: Response, next: NextFunction) {
    try {
      const role = await rolesService.updateRole(String(req.params.id), req.body, req.user!.id);
      return sendSuccess(res, role);
    } catch (err) {
      return next(err);
    }
  }
}

export const rolesController = new RolesController();
