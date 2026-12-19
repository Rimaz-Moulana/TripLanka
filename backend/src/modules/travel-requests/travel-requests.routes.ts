import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { travelRequestsService } from './travel-requests.service.js';
import {
  assignRequestSchema,
  commentRequestSchema,
  createTravelRequestSchema,
  transitionRequestSchema,
} from './travel-requests.validation.js';

const router = Router();
router.use(authenticate(), requireModule('travel_requests'));

router.get('/', requirePermissions('travel_requests.read'), async (req, res, next) => {
  try {
    const { items, meta } = await travelRequestsService.list(req.user!, req.query);
    return sendSuccess(res, items, 200, meta);
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('travel_requests.create'), validateBody(createTravelRequestSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await travelRequestsService.create(req.user!, req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('travel_requests.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await travelRequestsService.getById(String(req.params.id), req.user!));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/transition', validateBody(transitionRequestSchema), async (req, res, next) => {
  try {
    return sendSuccess(
      res,
      await travelRequestsService.transitionStatus(String(req.params.id), req.body.toStatus, req.user!, req.body.comment),
    );
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/assign', requirePermissions('travel_requests.assign'), validateBody(assignRequestSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await travelRequestsService.assignCoordinator(String(req.params.id), req.body.assignedToId, req.user!));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/comments', validateBody(commentRequestSchema), async (req, res, next) => {
  try {
    return sendSuccess(
      res,
      await travelRequestsService.addComment(String(req.params.id), req.user!, req.body.body, req.body.isInternal),
      201,
    );
  } catch (err) {
    return next(err);
  }
});

export default router;
