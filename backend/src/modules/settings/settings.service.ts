import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { metadataCache } from '../../common/cache.js';
import { NotFoundError } from '../../common/errors.js';

export class SettingsService {
  async getPublicSettings() {
    const cacheKey = 'settings:public';
    const cached = metadataCache.get<Record<string, unknown>>(cacheKey);
    if (cached) return cached;

    const rows = await prisma.systemSetting.findMany({
      where: {
        status: 'PUBLISHED',
        key: { in: ['general', 'branding', 'theme', 'maintenance'] },
      },
    });
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    metadataCache.set(cacheKey, map, 30_000);
    return map;
  }

  async listAll() {
    return prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async getByKey(key: string) {
    const row = await prisma.systemSetting.findUnique({ where: { key } });
    if (!row) throw new NotFoundError(`Setting '${key}' not found`);
    return row;
  }

  async upsert(key: string, value: Record<string, unknown>, category: string, actorId: string) {
    const existing = await prisma.systemSetting.findUnique({ where: { key } });
    const nextVersion = (existing?.version ?? 0) + 1;

    const saved = await prisma.$transaction(async (tx) => {
      const setting = await tx.systemSetting.upsert({
        where: { key },
        update: {
          category,
          value: value as Prisma.InputJsonValue,
          version: nextVersion,
        },
        create: {
          key,
          category,
          value: value as Prisma.InputJsonValue,
          status: 'PUBLISHED',
          version: 1,
        },
      });
      await tx.metadataAuditLog.create({
        data: {
          actorId,
          entityType: 'system_setting',
          entityKey: key,
          action: existing ? 'UPDATE' : 'CREATE',
          oldValue: (existing?.value ?? null) as Prisma.InputJsonValue,
          newValue: value as Prisma.InputJsonValue,
        },
      });
      return setting;
    });

    metadataCache.invalidate('settings:');
    return saved;
  }

  async listEmailTemplates() {
    return prisma.emailTemplate.findMany({ orderBy: { key: 'asc' } });
  }

  async updateEmailTemplate(
    id: string,
    data: { name?: string; subject?: string; bodyHtml?: string; bodyText?: string; isActive?: boolean },
    actorId: string,
  ) {
    const existing = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Email template not found');

    const updated = await prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.subject !== undefined ? { subject: data.subject } : {}),
        ...(data.bodyHtml !== undefined ? { bodyHtml: data.bodyHtml } : {}),
        ...(data.bodyText !== undefined ? { bodyText: data.bodyText } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        version: existing.version + 1,
      },
    });
    await prisma.metadataAuditLog.create({
      data: { actorId, entityType: 'email_template', entityKey: existing.key, action: 'UPDATE', newValue: updated as unknown as Prisma.InputJsonValue },
    });
    return updated;
  }

  async listCurrencies() {
    return prisma.currency.findMany({
      include: { exchangeRates: { where: { isCurrent: true }, take: 1 } },
      orderBy: [{ isBase: 'desc' }, { code: 'asc' }],
    });
  }

  async updateExchangeRate(currencyCode: string, rateToLkr: number, actorId: string) {
    const currency = await prisma.currency.findUnique({ where: { code: currencyCode } });
    if (!currency) throw new NotFoundError('Currency not found');

    await prisma.$transaction(async (tx) => {
      await tx.exchangeRate.updateMany({
        where: { currencyCode, isCurrent: true },
        data: { isCurrent: false },
      });
      await tx.exchangeRate.create({
        data: { currencyCode, rateToLkr, isCurrent: true },
      });
      await tx.metadataAuditLog.create({
        data: { actorId, entityType: 'exchange_rate', entityKey: currencyCode, action: 'UPDATE', newValue: { rateToLkr } },
      });
    });

    return this.listCurrencies();
  }
}

export const settingsService = new SettingsService();
