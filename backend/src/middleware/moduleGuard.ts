import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { metadataCache } from '../common/cache.js';
import { ForbiddenError } from '../common/errors.js';

export function requireModule(moduleKey: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    // Super Admin can always access modules to manage/re-enable them
    if (req.user?.roles.includes('SUPER_ADMIN')) {
      return next();
    }

    const cacheKey = `module:enabled:${moduleKey}`;
    let isEnabled = metadataCache.get<boolean>(cacheKey);

    if (isEnabled === null) {
      const mod = await prisma.module.findUnique({
        where: { key: moduleKey },
        select: { isEnabled: true },
      });
      isEnabled = mod ? mod.isEnabled : true;
      metadataCache.set(cacheKey, isEnabled, 30_000);
    }

    if (!isEnabled) {
      return next(new ForbiddenError(`Module '${moduleKey}' is currently disabled by administrator.`));
    }

    return next();
  };
}
