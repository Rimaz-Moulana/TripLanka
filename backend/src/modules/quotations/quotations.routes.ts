import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { quotationsService } from './quotations.service.js';
import { createQuotationSchema, respondQuotationSchema } from './quotations.validation.js';

const router = Router();
router.use(authenticate(), requireModule('quotations'));

router.get('/', requirePermissions('quotations.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await quotationsService.list(req.user!));
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('quotations.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await quotationsService.getById(String(req.params.id), req.user!));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('quotations.manage'), validateBody(createQuotationSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await quotationsService.create(req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/send', requirePermissions('quotations.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await quotationsService.sendQuotation(String(req.params.id), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/respond', requirePermissions('quotations.respond'), validateBody(respondQuotationSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await quotationsService.respond(String(req.params.id), req.user!, req.body.action, req.body.notes));
  } catch (err) {
    return next(err);
  }
});

export default router;
