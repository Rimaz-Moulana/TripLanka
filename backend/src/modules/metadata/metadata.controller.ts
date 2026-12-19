import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../common/response.js';
import { metadataService } from './metadata.service.js';

export class MetadataController {
  async bootstrap(req: Request, res: Response, next: NextFunction) {
    try {
      const roles = req.user?.roles ?? [];
      const permissions = req.user?.permissions ?? [];
      const data = await metadataService.getBootstrapRuntime(roles, permissions);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }

  async listModules(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.listModules());
    } catch (err) {
      return next(err);
    }
  }

  async upsertModule(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.upsertModule(req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async toggleModule(req: Request, res: Response, next: NextFunction) {
    try {
      const isEnabled = Boolean(req.body.isEnabled);
      return sendSuccess(res, await metadataService.toggleModule(String(req.params.key), isEnabled, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async upsertModuleField(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.addOrUpdateModuleField(String(req.params.key), req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async deleteModuleField(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.deleteModuleField(String(req.params.key), String(req.params.fieldKey), req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listForms(req: Request, res: Response, next: NextFunction) {
    try {
      const publishedOnly = req.query.published === 'true';
      return sendSuccess(res, await metadataService.listForms(publishedOnly));
    } catch (err) {
      return next(err);
    }
  }

  async getForm(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.getFormByKey(String(req.params.key)));
    } catch (err) {
      return next(err);
    }
  }

  async upsertForm(req: Request, res: Response, next: NextFunction) {
    try {
      const publish = req.query.draft !== 'true';
      return sendSuccess(res, await metadataService.upsertForm(req.body, req.user!.id, publish));
    } catch (err) {
      return next(err);
    }
  }

  async publishForm(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.publishForm(String(req.params.key), req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async rollback(req: Request, res: Response, next: NextFunction) {
    try {
      const { entityType, entityKey, version } = req.body;
      return sendSuccess(res, await metadataService.rollbackEntity(entityType, entityKey, Number(version), req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listWorkflows(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.listWorkflows());
    } catch (err) {
      return next(err);
    }
  }

  async getWorkflow(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.getWorkflow(String(req.params.key)));
    } catch (err) {
      return next(err);
    }
  }

  async upsertWorkflow(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.upsertWorkflow(req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listMenus(req: Request, res: Response, next: NextFunction) {
    try {
      const group = typeof req.query.group === 'string' ? req.query.group : undefined;
      return sendSuccess(res, await metadataService.listMenus(group));
    } catch (err) {
      return next(err);
    }
  }

  async upsertMenu(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.upsertMenu(req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listWidgets(req: Request, res: Response, next: NextFunction) {
    try {
      const portal = typeof req.query.portal === 'string' ? req.query.portal : undefined;
      return sendSuccess(res, await metadataService.listWidgets(portal));
    } catch (err) {
      return next(err);
    }
  }

  async upsertWidget(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.upsertWidget(req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listReportDefs(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.listReportDefs());
    } catch (err) {
      return next(err);
    }
  }

  async upsertReportDef(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.upsertReportDef(req.body, req.user!.id));
    } catch (err) {
      return next(err);
    }
  }

  async listAuditLogs(_req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.getAuditLogs());
    } catch (err) {
      return next(err);
    }
  }

  async listVersions(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, await metadataService.listVersions(String(req.params.entityType), String(req.params.entityKey)));
    } catch (err) {
      return next(err);
    }
  }
}

export const metadataController = new MetadataController();
