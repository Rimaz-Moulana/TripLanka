import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { usersController } from './users.controller.js';
import { adminResetPasswordSchema, createUserSchema, updateUserSchema } from './users.validation.js';

const router = Router();
router.use(authenticate());

router.get('/', requirePermissions('users.read'), (req, res, next) => usersController.list(req, res, next));
router.get('/:id', requirePermissions('users.read'), (req, res, next) => usersController.getById(req, res, next));
router.post('/', requirePermissions('users.manage'), validateBody(createUserSchema), (req, res, next) => usersController.create(req, res, next));
router.patch('/:id', requirePermissions('users.manage'), validateBody(updateUserSchema), (req, res, next) => usersController.update(req, res, next));
router.post('/:id/reset-password', requirePermissions('users.manage'), validateBody(adminResetPasswordSchema), (req, res, next) => usersController.resetPassword(req, res, next));
router.get('/:id/login-history', requirePermissions('users.read'), (req, res, next) => usersController.loginHistory(req, res, next));

export default router;
