import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { settingsController } from './settings.controller.js';

const router = Router();

router.get('/public', (req, res, next) => settingsController.getPublic(req, res, next));
router.get('/currencies', (req, res, next) => settingsController.listCurrencies(req, res, next));

router.use(authenticate());
router.get('/', requirePermissions('settings.read'), (req, res, next) => settingsController.listAll(req, res, next));
router.get('/email-templates', requirePermissions('settings.read'), (req, res, next) => settingsController.listEmailTemplates(req, res, next));
router.patch('/email-templates/:id', requirePermissions('settings.manage'), (req, res, next) => settingsController.updateEmailTemplate(req, res, next));
router.put('/currencies/:code/rate', requirePermissions('settings.manage'), (req, res, next) => settingsController.updateExchangeRate(req, res, next));
router.get('/:key', requirePermissions('settings.read'), (req, res, next) => settingsController.getByKey(req, res, next));
router.put('/:key', requirePermissions('settings.manage'), (req, res, next) => settingsController.upsert(req, res, next));

export default router;
