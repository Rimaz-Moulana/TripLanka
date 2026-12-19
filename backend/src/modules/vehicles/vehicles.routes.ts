import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { vehiclesService } from './vehicles.service.js';
import { assignVehicleSchema, createVehicleSchema, maintenanceSchema, updateVehicleSchema } from './vehicles.validation.js';

const router = Router();
router.use(authenticate(), requireModule('vehicles'));

router.get('/', requirePermissions('vehicles.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.list(req.query));
  } catch (err) {
    return next(err);
  }
});

router.get('/availability', requirePermissions('vehicles.read'), async (req, res, next) => {
  try {
    const startDate = String(req.query.startDate || '');
    const endDate = String(req.query.endDate || '');
    return sendSuccess(res, await vehiclesService.getAvailableVehicles(startDate, endDate));
  } catch (err) {
    return next(err);
  }
});

router.get('/expiring-documents', requirePermissions('vehicles.read'), async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 45;
    return sendSuccess(res, await vehiclesService.getExpiringDocuments(days));
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermissions('vehicles.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.getById(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('vehicles.manage'), validateBody(createVehicleSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.create(req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requirePermissions('vehicles.manage'), validateBody(updateVehicleSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.update(String(req.params.id), req.body, req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/maintenance', requirePermissions('vehicles.manage'), validateBody(maintenanceSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.addMaintenance(String(req.params.id), req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/assign', requirePermissions('vehicles.assign'), validateBody(assignVehicleSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await vehiclesService.assignToBooking(String(req.params.id), req.body, req.user!.id), 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
