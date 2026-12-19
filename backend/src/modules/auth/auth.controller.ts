import { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { sendSuccess } from '../../common/response.js';
import { authService } from './auth.service.js';

const COOKIE_BASE = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'lax' as const,
  path: '/',
};

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('tl_access', accessToken, { ...COOKIE_BASE, maxAge: 15 * 60 * 1000 });
  res.cookie('tl_refresh', refreshToken, { ...COOKIE_BASE, maxAge: 30 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('tl_access', COOKIE_BASE);
  res.clearCookie('tl_refresh', COOKIE_BASE);
}

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.registerTraveler({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      setAuthCookies(res, result.accessToken, result.refreshToken);
      return sendSuccess(res, result, 201);
    } catch (err) {
      return next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      setAuthCookies(res, result.accessToken, result.refreshToken);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.body?.refreshToken || (req.cookies?.tl_refresh as string | undefined);
      if (!rawToken) {
        return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Refresh token missing' } });
      }
      const result = await authService.refreshTokens(rawToken, req.ip, req.get('user-agent'));
      setAuthCookies(res, result.accessToken, result.refreshToken);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.body?.refreshToken || (req.cookies?.tl_refresh as string | undefined);
      await authService.logout(rawToken, req.user?.id);
      clearAuthCookies(res);
      return sendSuccess(res, { message: 'Signed out successfully.' });
    } catch (err) {
      return next(err);
    }
  }

  async me(req: Request, res: Response) {
    return sendSuccess(res, req.user);
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.requestPasswordReset(req.body.email);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.resetPassword(req.body.token, req.body.password);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.verifyEmail(req.body.token);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async listSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const sessions = await authService.listSessions(req.user!.id);
      return sendSuccess(res, sessions);
    } catch (err) {
      return next(err);
    }
  }

  async revokeSession(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.revokeSession(req.user!.id, String(req.params.sessionId));
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }
}

export const authController = new AuthController();
