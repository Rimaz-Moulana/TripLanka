import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../common/response.js';
import { usersService } from './users.service.js';

export class UsersController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await usersService.list(req.query);
      return sendSuccess(res, items, 200, meta);
    } catch (err) {
      return next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.getById(String(req.params.id));
      return sendSuccess(res, user);
    } catch (err) {
      return next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.create(req.body, req.user!.id);
      return sendSuccess(res, user, 201);
    } catch (err) {
      return next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.update(String(req.params.id), req.body, req.user!.id);
      return sendSuccess(res, user);
    } catch (err) {
      return next(err);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await usersService.adminResetPassword(String(req.params.id), req.body.newPassword, req.user!.id);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async loginHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const history = await usersService.getLoginHistory(String(req.params.id));
      return sendSuccess(res, history);
    } catch (err) {
      return next(err);
    }
  }
}

export const usersController = new UsersController();
