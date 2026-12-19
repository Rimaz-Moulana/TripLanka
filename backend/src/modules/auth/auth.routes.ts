import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { env } from '../../config/env.js';
import { authController } from './auth.controller.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerTravelerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.validation.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'production' ? 40 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Please wait and try again.' } },
});

router.post('/register', authLimiter, validateBody(registerTravelerSchema), (req, res, next) => authController.register(req, res, next));
router.post('/login', authLimiter, validateBody(loginSchema), (req, res, next) => authController.login(req, res, next));
router.post('/refresh', validateBody(refreshSchema), (req, res, next) => authController.refresh(req, res, next));
router.post('/logout', authenticate(true), (req, res, next) => authController.logout(req, res, next));
router.get('/me', authenticate(), (req, res) => authController.me(req, res));
router.get('/session', authenticate(true), (req, res) => res.json({ success: true, data: req.user ?? null }));
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), (req, res, next) => authController.forgotPassword(req, res, next));
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), (req, res, next) => authController.resetPassword(req, res, next));
router.post('/change-password', authenticate(), validateBody(changePasswordSchema), (req, res, next) => authController.changePassword(req, res, next));
router.post('/verify-email', validateBody(verifyEmailSchema), (req, res, next) => authController.verifyEmail(req, res, next));
router.get('/sessions', authenticate(), (req, res, next) => authController.listSessions(req, res, next));
router.delete('/sessions/:sessionId', authenticate(), (req, res, next) => authController.revokeSession(req, res, next));

export default router;
