import argon2 from 'argon2';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { ConflictError, NotFoundError } from '../../common/errors.js';
import { buildPaginationMeta, parsePagination } from '../../common/response.js';
import { writeAuditLog } from '../../common/audit.js';

export class UsersService {
  async list(query: Record<string, unknown>) {
    const { page, limit, skip, search } = parsePagination(query);
    const status = typeof query.status === 'string' && query.status ? query.status : undefined;
    const roleCode = typeof query.role === 'string' && query.role ? query.role : undefined;

    const where: Prisma.UserWhereInput = {
      ...(status ? { status: status as never } : {}),
      ...(roleCode ? { userRoles: { some: { role: { code: roleCode } } } } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          country: true,
          status: true,
          emailVerified: true,
          lastLoginAt: true,
          createdAt: true,
          userRoles: { select: { role: { select: { id: true, code: true, name: true } } } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items: items.map((u) => ({
        ...u,
        roles: u.userRoles.map((ur) => ur.role),
        userRoles: undefined,
      })),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        country: true,
        avatarUrl: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: { select: { role: { select: { id: true, code: true, name: true } } } },
      },
    });
    if (!user) throw new NotFoundError('User not found');
    return {
      ...user,
      roles: user.userRoles.map((ur) => ur.role),
      userRoles: undefined,
    };
  }

  async create(
    input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone?: string;
      country?: string;
      roleCodes: string[];
      status?: 'PENDING_VERIFICATION' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    },
    actorId: string,
  ) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictError('Email already exists');

    const roles = await prisma.role.findMany({ where: { code: { in: input.roleCodes } } });
    if (roles.length === 0) throw new NotFoundError('No valid roles found');

    const passwordHash = await argon2.hash(input.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone ?? null,
          country: input.country ?? null,
          status: input.status ?? 'ACTIVE',
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });

      await tx.userRole.createMany({
        data: roles.map((r) => ({ userId: user.id, roleId: r.id })),
      });

      if (roles.some((r) => r.code === 'TRAVELER')) {
        await tx.traveler.create({
          data: { userId: user.id, nationality: input.country ?? null },
        });
      }

      await writeAuditLog(
        {
          actorId,
          action: 'USER_CREATED',
          entityType: 'User',
          entityId: user.id,
          details: { roleCodes: roles.map((r) => r.code) },
        },
        tx,
      );

      return user;
    });

    return this.getById(created.id);
  }

  async update(
    id: string,
    input: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      country?: string | null;
      status?: 'PENDING_VERIFICATION' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
      roleCodes?: string[];
    },
    actorId: string,
  ) {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('User not found');

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
          ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.country !== undefined ? { country: input.country } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        },
      });

      if (input.roleCodes) {
        const roles = await tx.role.findMany({ where: { code: { in: input.roleCodes } } });
        await tx.userRole.deleteMany({ where: { userId: id } });
        await tx.userRole.createMany({
          data: roles.map((r) => ({ userId: id, roleId: r.id })),
        });
      }

      if (input.status === 'INACTIVE' || input.status === 'SUSPENDED') {
        await tx.userSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await writeAuditLog(
        {
          actorId,
          action: 'USER_UPDATED',
          entityType: 'User',
          entityId: id,
          details: input,
        },
        tx,
      );
    });

    return this.getById(id);
  }

  async adminResetPassword(id: string, newPassword: string, actorId: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundError('User not found');

    const passwordHash = await argon2.hash(newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
      });
      await tx.userSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await writeAuditLog(
        { actorId, action: 'ADMIN_PASSWORD_RESET', entityType: 'User', entityId: id },
        tx,
      );
    });

    return { message: 'User password reset successfully.' };
  }

  async getLoginHistory(id: string) {
    return prisma.auditLog.findMany({
      where: {
        actorId: id,
        action: { in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
}

export const usersService = new UsersService();
