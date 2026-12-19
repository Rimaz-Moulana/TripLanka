import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { rolesController } from './roles.controller.js';
import { createRoleSchema, updateRoleSchema } from './roles.validation.js';

const router = Router();
router.use(authenticate());

router.get('/', requirePermissions('roles.read'), (req, res, next) => rolesController.listRoles(req, res, next));
router.get('/permissions', requirePermissions('roles.read'), (req, res, next) => rolesController.listPermissions(req, res, next));
router.post('/', requirePermissions('roles.manage'), validateBody(createRoleSchema), (req, res, next) => rolesController.createRole(req, res, next));
router.patch('/:id', requirePermissions('roles.manage'), validateBody(updateRoleSchema), (req, res, next) => rolesController.updateRole(req, res, next));

export default router;
