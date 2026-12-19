import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { driversService } from './drivers.service.js';
import {
  assignDriverSchema,
  createDriverSchema,
  driverAvailabilitySchema,
  driverTripStatusSchema,
  updateDriverSchema,
} from './drivers.validation.js';

const router = Router();
router.use(authenticate(), requireModule('drivers'));

// Driver Portal endpoints
router.get('/portal/me', requirePermissions('driver_portal.access'), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.getMyDriverPortal(req.user!));
  } catch (err) {
    return next(err);
  }
});

router.patch('/portal/assignments/:assignmentId/status', requirePermissions('driver_portal.access'), validateBody(driverTripStatusSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.updateMyAssignmentStatus(req.user!, String(req.params.assignmentId), req.body));
  } catch (err) {
    return next(err);
  }
});

// Admin / Manager Driver endpoints
router.get('/', requirePermissions('drivers.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.list(req.query));
  } catch (err) {
    return next(err);
  }
});

router.get('/availability', requirePermissions('drivers.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.getAvailableDrivers(String(req.query.startDate || ''), String(req.query.endDate || '')));
  } catch (err) {
    return next(err);
  }
});

router.get('/expiring-licenses', requirePermissions('drivers.read'), async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 45;
    return sendSuccess(res, await driversService.getExpiringLicenses(days));
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('drivers.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.getById(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('drivers.manage'), validateBody(createDriverSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.create(req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requirePermissions('drivers.manage'), validateBody(updateDriverSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.update(String(req.params.id), req.body, req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/availability', requirePermissions('drivers.manage'), validateBody(driverAvailabilitySchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.addAvailability(String(req.params.id), req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/assign', requirePermissions('drivers.assign'), validateBody(assignDriverSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await driversService.assignToBooking(String(req.params.id), req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
