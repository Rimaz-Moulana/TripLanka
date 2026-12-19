import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { ForbiddenError, UnauthorizedError } from '../common/errors.js';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface AccessPayload {
  sub: string;
  email: string;
  type: string;
}

export async function loadUserAuthContext(userId: string): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      status: true,
      userRoles: {
        select: {
          role: {
            select: {
              code: true,
              isActive: true,
              rolePermissions: {
                select: {
                  permission: { select: { code: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== 'ACTIVE') {
    return null;
  }

  const roles = user.userRoles
    .filter((ur) => ur.role.isActive)
    .map((ur) => ur.role.code);

  const permissionSet = new Set<string>();
  for (const ur of user.userRoles) {
    if (!ur.role.isActive) continue;
    for (const rp of ur.role.rolePermissions) {
      permissionSet.add(rp.permission.code);
    }
  }

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles,
    permissions: Array.from(permissionSet),
  };
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const cookieToken = req.cookies?.tl_access as string | undefined;
  return cookieToken || null;
}

export function authenticate(optional = false) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractToken(req);
    if (!token) {
      if (optional) return next();
      return next(new UnauthorizedError('Authentication token missing'));
    }

    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload;
      if (payload.type !== 'access') {
        if (optional) return next();
        return next(new UnauthorizedError('Invalid token type'));
      }

      const authUser = await loadUserAuthContext(payload.sub);
      if (!authUser) {
        if (optional) return next();
        return next(new UnauthorizedError('Account is inactive or unavailable'));
      }

      req.user = authUser;
      return next();
    } catch {
      if (optional) return next();
      return next(new UnauthorizedError('Invalid or expired authentication token'));
    }
  };
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (req.user.roles.includes('SUPER_ADMIN')) {
      return next();
    }
    const hasRole = allowedRoles.some((r) => req.user!.roles.includes(r));
    if (!hasRole) {
      return next(new ForbiddenError(`Required role: ${allowedRoles.join(' or ')}`));
    }
    return next();
  };
}

export function requirePermissions(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (req.user.roles.includes('SUPER_ADMIN')) {
      return next();
    }
    const hasAll = requiredPermissions.every((p) => req.user!.permissions.includes(p));
    if (!hasAll) {
      return next(new ForbiddenError(`Missing required permission: ${requiredPermissions.join(', ')}`));
    }
    return next();
  };
}
