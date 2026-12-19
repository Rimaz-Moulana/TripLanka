import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { bookingsService } from './bookings.service.js';

const router = Router();
router.use(authenticate(), requireModule('bookings'));

const transitionSchema = z.object({
  toStatus: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  notes: z.string().max(1000).optional(),
});

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().min(3).max(2000),
});

router.get('/', requirePermissions('bookings.read'), async (req, res, next) => {
  try {
    const { items, meta } = await bookingsService.list(req.user!, req.query);
    return sendSuccess(res, items, 200, meta);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('bookings.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await bookingsService.getById(String(req.params.id), req.user!));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/transition', requirePermissions('bookings.manage'), validateBody(transitionSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await bookingsService.transitionStatus(String(req.params.id), req.body.toStatus, req.user!, req.body.notes));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/feedback', validateBody(feedbackSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await bookingsService.submitFeedback(String(req.params.id), req.user!, req.body.rating, req.body.feedback));
  } catch (err) {
    return next(err);
  }
});

export default router;
