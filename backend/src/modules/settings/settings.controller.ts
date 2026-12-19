import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess } from '../../common/response.js';
import { settingsService } from './settings.service.js';

const upsertSettingSchema = z.object({
  category: z.string().default('general'),
  value: z.record(z.unknown()),
});

export class SettingsController {
  async getPublic(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.getPublicSettings());
    } catch (err) {
      return next(err);
    }
  }

  async listAll(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.listAll());
    } catch (err) {
      return next(err);
    }
  }

  async getByKey(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.getByKey(String(req.params.key)));
    } catch (err) {
      return next(err);
    }
  }

  async upsert(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = upsertSettingSchema.parse(req.body);
      return sendSuccess(res, await settingsService.upsert(String(req.params.key), parsed.value, parsed.category, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listEmailTemplates(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.listEmailTemplates());
    } catch (err) {
      return next(err);
    }
  }

  async updateEmailTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.updateEmailTemplate(String(req.params.id), req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listCurrencies(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await settingsService.listCurrencies());
    } catch (err) {
      return next(err);
    }
  }

  async updateExchangeRate(req: Request, res: Response, next: NextFunction) {
    try {
      const rate = Number(req.body.rateToLkr);
      return sendSuccess(res, await settingsService.updateExchangeRate(String(req.params.code), rate, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }
}

export const settingsController = new SettingsController();
