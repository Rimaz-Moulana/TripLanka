import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { createPaymentSchema, createRefundSchema, paymentsService } from './payments.service.js';

const router = Router();
router.use(authenticate(), requireModule('finance'));

router.get('/', requirePermissions('payments.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await paymentsService.list(req.user!));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('payments.manage'), validateBody(createPaymentSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await paymentsService.recordPayment(req.body, req.user!), 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/refunds', requirePermissions('payments.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await paymentsService.listRefunds());
  } catch (err) {
    return next(err);
  }
});

router.post('/refunds', requirePermissions('payments.manage'), validateBody(createRefundSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await paymentsService.recordRefund(req.body, req.user!), 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
