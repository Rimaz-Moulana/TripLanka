import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { itinerariesService } from './itineraries.service.js';
import { upsertItinerarySchema } from './itineraries.validation.js';

const router = Router();

// Public shared itinerary view
router.get('/shared/:shareToken', async (req, res, next) => {
  try {
    return sendSuccess(res, await itinerariesService.getByShareToken(String(req.params.shareToken)));
  } catch (err) {
    return next(err);
  }
});

router.use(authenticate(), requireModule('itineraries'));

router.get('/', requirePermissions('itineraries.read'), async (req, res, next) => {
  try {
    const templatesOnly = req.query.templates === 'true';
    return sendSuccess(res, await itinerariesService.list(req.user!, templatesOnly));
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('itineraries.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await itinerariesService.getById(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('itineraries.manage'), validateBody(upsertItinerarySchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await itinerariesService.create(req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', requirePermissions('itineraries.manage'), validateBody(upsertItinerarySchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await itinerariesService.update(String(req.params.id), req.body, req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/duplicate', requirePermissions('itineraries.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await itinerariesService.duplicate(String(req.params.id), req.user!.id, req.body?.travelRequestId), 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
