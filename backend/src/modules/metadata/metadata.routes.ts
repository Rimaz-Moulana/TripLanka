import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { metadataController } from './metadata.controller.js';
import {
  moduleFieldSchema,
  upsertFormSchema,
  upsertMenuSchema,
  upsertModuleSchema,
  upsertReportDefSchema,
  upsertWidgetSchema,
  upsertWorkflowSchema,
} from './metadata.validation.js';

const router = Router();

// Public/session-aware runtime bootstrap & published form retrieval
router.get('/bootstrap', authenticate(true), (req, res, next) => metadataController.bootstrap(req, res, next));
router.get('/forms/:key', authenticate(true), (req, res, next) => metadataController.getForm(req, res, next));
router.get('/workflows/:key', authenticate(true), (req, res, next) => metadataController.getWorkflow(req, res, next));

// Authenticated admin metadata management
router.use(authenticate());

router.get('/modules', requirePermissions('metadata.read'), (req, res, next) => metadataController.listModules(req, res, next));
router.post('/modules', requirePermissions('metadata.manage'), validateBody(upsertModuleSchema), (req, res, next) => metadataController.upsertModule(req, res, next));
router.patch('/modules/:key/toggle', requirePermissions('metadata.manage'), (req, res, next) => metadataController.toggleModule(req, res, next));
router.post('/modules/:key/fields', requirePermissions('metadata.manage'), validateBody(moduleFieldSchema), (req, res, next) => metadataController.upsertModuleField(req, res, next));
router.delete('/modules/:key/fields/:fieldKey', requirePermissions('metadata.manage'), (req, res, next) => metadataController.deleteModuleField(req, res, next));

router.get('/forms', requirePermissions('metadata.read'), (req, res, next) => metadataController.listForms(req, res, next));
router.post('/forms', requirePermissions('metadata.manage'), validateBody(upsertFormSchema), (req, res, next) => metadataController.upsertForm(req, res, next));
router.post('/forms/:key/publish', requirePermissions('metadata.publish'), (req, res, next) => metadataController.publishForm(req, res, next));
router.post('/rollback', requirePermissions('metadata.publish'), (req, res, next) => metadataController.rollback(req, res, next));

router.get('/workflows', requirePermissions('metadata.read'), (req, res, next) => metadataController.listWorkflows(req, res, next));
router.post('/workflows', requirePermissions('metadata.manage'), validateBody(upsertWorkflowSchema), (req, res, next) => metadataController.upsertWorkflow(req, res, next));

router.get('/menus', requirePermissions('metadata.read'), (req, res, next) => metadataController.listMenus(req, res, next));
router.post('/menus', requirePermissions('metadata.manage'), validateBody(upsertMenuSchema), (req, res, next) => metadataController.upsertMenu(req, res, next));

router.get('/widgets', requirePermissions('metadata.read'), (req, res, next) => metadataController.listWidgets(req, res, next));
router.post('/widgets', requirePermissions('metadata.manage'), validateBody(upsertWidgetSchema), (req, res, next) => metadataController.upsertWidget(req, res, next));

router.get('/reports', requirePermissions('metadata.read'), (req, res, next) => metadataController.listReportDefs(req, res, next));
router.post('/reports', requirePermissions('metadata.manage'), validateBody(upsertReportDefSchema), (req, res, next) => metadataController.upsertReportDef(req, res, next));

router.get('/audit-logs', requirePermissions('metadata.read'), (req, res, next) => metadataController.listAuditLogs(req, res, next));
router.get('/versions/:entityType/:entityKey', requirePermissions('metadata.read'), (req, res, next) => metadataController.listVersions(req, res, next));

export default router;
