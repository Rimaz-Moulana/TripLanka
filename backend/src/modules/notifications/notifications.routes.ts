import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { sendSuccess } from '../../common/response.js';
import { notificationService } from './notification.service.js';

const router = Router();
router.use(authenticate());

router.get('/me', async (req, res, next) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    return sendSuccess(res, await notificationService.listForUser(req.user!.id, unreadOnly));
  } catch (err) {
    return next(err);
  }
});

router.post('/me/read-all', async (req, res, next) => {
  try {
    return sendSuccess(res, await notificationService.markAllRead(req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/me/:id/read', async (req, res, next) => {
  try {
    return sendSuccess(res, await notificationService.markRead(req.user!.id, String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.get('/templates', requirePermissions('notifications.manage'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await notificationService.listTemplates());
  } catch (err) {
    return next(err);
  }
});

router.patch('/templates/:id', requirePermissions('notifications.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await notificationService.updateTemplate(String(req.params.id), req.body));
  } catch (err) {
    return next(err);
  }
});

export default router;
