import argon2 from 'argon2';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../common/errors.js';
import { generateRandomToken, hashToken } from '../../common/crypto.js';
import { writeAuditLog } from '../../common/audit.js';
import { loadUserAuthContext } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';
import { emailProvider } from '../notifications/notification.provider.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

export class AuthService {
  private signAccessToken(userId: string, email: string): string {
    return jwt.sign({ sub: userId, email, type: 'access' }, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
    });
  }

  private signRefreshToken(userId: string, sessionId: string): string {
    return jwt.sign({ sub: userId, sid: sessionId, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
    });
  }

  async registerTraveler(input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    country: string;
    password: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictError('An account with this email already exists.');
    }

    const travelerRole = await prisma.role.findUnique({ where: { code: 'TRAVELER' } });
    if (!travelerRole) {
      throw new Error('TRAVELER role is not seeded in the database.');
    }

    const passwordHash = await argon2.hash(input.password);
    const rawVerificationToken = generateRandomToken(24);
    const verificationHash = hashToken(rawVerificationToken);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          country: input.country,
          status: 'ACTIVE',
          emailVerified: false,
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, roleId: travelerRole.id },
      });

      await tx.traveler.create({
        data: {
          userId: user.id,
          nationality: input.country,
        },
      });

      await tx.emailVerification.create({
        data: {
          userId: user.id,
          tokenHash: verificationHash,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      await writeAuditLog(
        {
          actorId: user.id,
          action: 'TRAVELER_REGISTERED',
          entityType: 'User',
          entityId: user.id,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        },
        tx,
      );

      return user;
    });

    await notificationService.dispatch({
      userId: created.id,
      eventKey: 'TRAVELER_REGISTERED',
      email: created.email,
      variables: { firstName: created.firstName, lastName: created.lastName },
      linkUrl: '/portal',
    });

    const verifyUrl = `${env.WEB_APP_URL}/verify-email?token=${rawVerificationToken}`;
    await emailProvider.sendEmail({
      to: created.email,
      subject: 'Verify your TripLanka email address',
      html: `<p>Welcome ${created.firstName},</p><p>Verify your email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
      text: `Verify your email: ${verifyUrl}`,
    });

    const sessionResult = await this.issueSessionTokens(created.id, created.email, input.ipAddress, input.userAgent);
    return {
      ...sessionResult,
      verificationTokenPreview: env.NODE_ENV !== 'production' ? rawVerificationToken : undefined,
    };
  }

  async login(input: { email: string; password: string; ipAddress?: string; userAgent?: string }) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenError('Account temporarily locked due to multiple failed login attempts. Try again later.');
    }

    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      throw new ForbiddenError('Account is deactivated or suspended. Please contact support.');
    }

    const valid = await argon2.verify(user.passwordHash, input.password);
    if (!valid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000) : null,
        },
      });
      await writeAuditLog({
        actorId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
      throw new UnauthorizedError('Invalid email or password.');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return this.issueSessionTokens(user.id, user.email, input.ipAddress, input.userAgent);
  }

  private async issueSessionTokens(userId: string, email: string, ipAddress?: string, userAgent?: string) {
    const rawRefresh = generateRandomToken(32);
    const refreshHash = hashToken(rawRefresh);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const session = await prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash: refreshHash,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
        expiresAt,
      },
    });

    const accessToken = this.signAccessToken(userId, email);
    const refreshToken = `${session.id}.${rawRefresh}`;
    const userContext = await loadUserAuthContext(userId);

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: 900,
      user: userContext,
    };
  }

  async refreshTokens(rawCompoundToken: string, ipAddress?: string, userAgent?: string) {
    const parts = rawCompoundToken.split('.');
    if (parts.length !== 2) {
      throw new UnauthorizedError('Invalid refresh token format.');
    }
    const [sessionId, rawSecret] = parts;
    const tokenHash = hashToken(rawSecret);

    const session = await prisma.userSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedError('Refresh session is expired or revoked.');
    }

    // Refresh token rotation & reuse detection
    if (session.refreshTokenHash !== tokenHash) {
      await prisma.userSession.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedError('Refresh token reuse detected. All sessions revoked.');
    }

    const nextRawSecret = generateRandomToken(32);
    const nextHash = hashToken(nextRawSecret);

    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: nextHash,
        ipAddress: ipAddress ?? session.ipAddress,
        userAgent: userAgent ?? session.userAgent,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = this.signAccessToken(session.userId, session.user.email);
    const userContext = await loadUserAuthContext(session.userId);
    if (!userContext) {
      throw new UnauthorizedError('Account is inactive.');
    }

    return {
      accessToken,
      refreshToken: `${session.id}.${nextRawSecret}`,
      expiresInSeconds: 900,
      user: userContext,
    };
  }

  async logout(rawCompoundToken?: string, userId?: string) {
    if (rawCompoundToken) {
      const [sessionId] = rawCompoundToken.split('.');
      if (sessionId) {
        await prisma.userSession.updateMany({
          where: { id: sessionId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    }
    if (userId) {
      await writeAuditLog({
        actorId: userId,
        action: 'LOGOUT',
        entityType: 'User',
        entityId: userId,
      });
    }
  }

  async requestPasswordReset(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { message: 'If an account exists for that email, a reset link has been sent.' };
    }

    const rawToken = generateRandomToken(24);
    const tokenHash = hashToken(rawToken);
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const resetUrl = `${env.WEB_APP_URL}/reset-password?token=${rawToken}`;
    await emailProvider.sendEmail({
      to: user.email,
      subject: 'TripLanka Password Reset Request',
      html: `<p>Hello ${user.firstName},</p><p>Reset your password here (valid for 1 hour): <a href="${resetUrl}">Reset Password</a></p>`,
      text: `Reset your password: ${resetUrl}`,
    });

    return {
      message: 'If an account exists for that email, a reset link has been sent.',
      ...(env.NODE_ENV !== 'production' ? { resetTokenPreview: rawToken } : {}),
    };
  }

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = hashToken(rawToken);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedError('Password reset token is invalid or expired.');
    }

    const passwordHash = await argon2.hash(newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
      });
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await writeAuditLog(
        { actorId: record.userId, action: 'PASSWORD_RESET', entityType: 'User', entityId: record.userId },
        tx,
      );
    });

    return { message: 'Password has been reset successfully.' };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) {
      throw new UnauthorizedError('Current password is incorrect.');
    }

    const passwordHash = await argon2.hash(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await writeAuditLog({
      actorId: userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: userId,
    });

    return { message: 'Password updated successfully.' };
  }

  async verifyEmail(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    const record = await prisma.emailVerification.findUnique({ where: { tokenHash } });
    if (!record || record.verifiedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedError('Email verification token is invalid or expired.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.emailVerification.update({
        where: { id: record.id },
        data: { verifiedAt: new Date() },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: { emailVerified: true, emailVerifiedAt: new Date() },
      });
    });

    return { message: 'Email verified successfully.' };
  }

  async listSessions(userId: string) {
    return prisma.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, userAgent: true, ipAddress: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    await prisma.userSession.updateMany({
      where: { id: sessionId, userId },
      data: { revokedAt: new Date() },
    });
    return { message: 'Session revoked.' };
  }
}

export const authService = new AuthService();
