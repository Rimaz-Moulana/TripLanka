import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { sendSuccess } from '../../common/response.js';
import { travelersService } from './travelers.service.js';

const router = Router();
router.use(authenticate());

router.get('/me', async (req, res, next) => {
  try {
    return sendSuccess(res, await travelersService.getMyProfile(req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.patch('/me', async (req, res, next) => {
  try {
    return sendSuccess(res, await travelersService.updateMyProfile(req.user!.id, req.body));
  } catch (err) {
    return next(err);
  }
});

router.post('/me/saved-destinations/:destinationId', async (req, res, next) => {
  try {
    return sendSuccess(res, await travelersService.toggleSavedDestination(req.user!.id, String(req.params.destinationId)));
  } catch (err) {
    return next(err);
  }
});

router.get('/', requirePermissions('travelers.read'), async (req, res, next) => {
  try {
    const { items, meta } = await travelersService.list(req.query);
    return sendSuccess(res, items, 200, meta);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('travelers.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await travelersService.getById(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

export default router;
