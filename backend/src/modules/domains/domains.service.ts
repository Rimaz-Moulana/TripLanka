import dns from 'node:dns/promises';
import net from 'node:net';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { metadataCache } from '../../common/cache.js';
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors.js';
import { generateRandomToken } from '../../common/crypto.js';
import { writeAuditLog } from '../../common/audit.js';

export function evaluateDnsLookup(params: {
  txtRecords: string[];
  cnameRecords: string[];
  aRecords: string[];
  verificationToken: string;
  expectedTarget: string;
}) {
  const expectedTxt = `triplanka-verify=${params.verificationToken}`;
  const txtRecordValid = params.txtRecords.some((r) => r.trim() === expectedTxt);

  const normalizedTarget = params.expectedTarget.trim().toLowerCase().replace(/\.$/, '');
  const isIpTarget = net.isIP(normalizedTarget) !== 0;

  let routingRecordValid = false;
  if (isIpTarget) {
    routingRecordValid = params.aRecords.some((ip) => ip.trim() === normalizedTarget);
  } else {
    routingRecordValid =
      params.cnameRecords.some((c) => c.trim().toLowerCase().replace(/\.$/, '') === normalizedTarget) ||
      params.aRecords.length > 0;
  }

  return {
    expectedTxt,
    txtRecordValid,
    routingRecordValid,
    dnsVerified: txtRecordValid && routingRecordValid,
  };
}

export function buildProxySnippets(domain: string) {
  const caddy = `${domain} {\n    reverse_proxy /api/v1/* api:4000\n    reverse_proxy /uploads/* api:4000\n    reverse_proxy /* web:3001\n}`;
  const nginx = `server {\n    listen 80;\n    server_name ${domain};\n    location /api/v1/ { proxy_pass http://127.0.0.1:4000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; }\n    location /uploads/ { proxy_pass http://127.0.0.1:4000; }\n    location / { proxy_pass http://127.0.0.1:3001; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; }\n}`;
  return { caddy, nginx };
}

export class DomainsService {
  async list() {
    const items = await prisma.customDomain.findMany({
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
    return items.map((d) => ({
      ...d,
      expectedTxtValue: `triplanka-verify=${d.verificationToken}`,
      proxySnippets: buildProxySnippets(d.domain),
    }));
  }

  async create(domain: string, expectedTarget: string, actorId: string) {
    const existing = await prisma.customDomain.findUnique({ where: { domain } });
    if (existing) {
      throw new ConflictError(`Domain '${domain}' is already registered.`);
    }

    const verificationToken = generateRandomToken(12);
    const txtRecordName = `_triplanka-verify.${domain}`;

    const created = await prisma.customDomain.create({
      data: {
        domain,
        expectedTarget: expectedTarget.trim().toLowerCase(),
        verificationToken,
        txtRecordName,
        status: 'PENDING_DNS',
      },
    });

    await writeAuditLog({
      actorId,
      action: 'CUSTOM_DOMAIN_ADDED',
      entityType: 'CustomDomain',
      entityId: created.id,
      details: { domain, expectedTarget },
    });

    return {
      ...created,
      expectedTxtValue: `triplanka-verify=${created.verificationToken}`,
      proxySnippets: buildProxySnippets(created.domain),
    };
  }

  async verifyDns(id: string, actorId: string) {
    const record = await prisma.customDomain.findUnique({ where: { id } });
    if (!record) throw new NotFoundError('Custom domain not found');

    const txtRecords: string[] = [];
    const cnameRecords: string[] = [];
    const aRecords: string[] = [];
    const errors: string[] = [];

    try {
      const txtGroups = await dns.resolveTxt(record.txtRecordName);
      for (const grp of txtGroups) txtRecords.push(grp.join(''));
    } catch (err) {
      errors.push(`TXT (${record.txtRecordName}): ${(err as NodeJS.ErrnoException).code || (err as Error).message}`);
    }

    try {
      const cnames = await dns.resolveCname(record.domain);
      cnameRecords.push(...cnames);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code && code !== 'ENODATA') {
        errors.push(`CNAME (${record.domain}): ${code}`);
      }
    }

    try {
      const ips = await dns.resolve4(record.domain);
      aRecords.push(...ips);
    } catch (err) {
      errors.push(`A (${record.domain}): ${(err as NodeJS.ErrnoException).code || (err as Error).message}`);
    }

    const evalResult = evaluateDnsLookup({
      txtRecords,
      cnameRecords,
      aRecords,
      verificationToken: record.verificationToken,
      expectedTarget: record.expectedTarget,
    });

    const nextStatus =
      record.status === 'ACTIVE'
        ? 'ACTIVE'
        : evalResult.dnsVerified
        ? 'DNS_VERIFIED'
        : 'PENDING_DNS';

    const diagnostics = {
      txtRecords,
      cnameRecords,
      aRecords,
      errors,
      expectedTxt: evalResult.expectedTxt,
      expectedTarget: record.expectedTarget,
    };

    const updated = await prisma.customDomain.update({
      where: { id },
      data: {
        dnsVerified: evalResult.dnsVerified,
        txtRecordValid: evalResult.txtRecordValid,
        routingRecordValid: evalResult.routingRecordValid,
        status: nextStatus,
        lastCheckedAt: new Date(),
        lastDiagnostics: diagnostics as Prisma.InputJsonValue,
      },
    });

    await writeAuditLog({
      actorId,
      action: 'CUSTOM_DOMAIN_DNS_CHECKED',
      entityType: 'CustomDomain',
      entityId: id,
      details: { domain: record.domain, ...evalResult },
    });

    return {
      ...updated,
      expectedTxtValue: `triplanka-verify=${updated.verificationToken}`,
      proxySnippets: buildProxySnippets(updated.domain),
    };
  }

  async activate(id: string, forceOverride: boolean, actorId: string) {
    const record = await prisma.customDomain.findUnique({ where: { id } });
    if (!record) throw new NotFoundError('Custom domain not found');

    if (!record.dnsVerified && !forceOverride) {
      throw new ValidationError(
        'DNS verification has not passed yet. Add the DNS records and click Verify DNS first, or enable Proxy/Local Override if using Cloudflare Proxy or local testing.',
      );
    }

    const activeCount = await prisma.customDomain.count({ where: { status: 'ACTIVE' } });

    const updated = await prisma.$transaction(async (tx) => {
      const dom = await tx.customDomain.update({
        where: { id },
        data: {
          status: 'ACTIVE',
          isPrimary: record.isPrimary || activeCount === 0,
          forceActivated: !record.dnsVerified && forceOverride,
          activatedAt: new Date(),
        },
      });

      await writeAuditLog(
        {
          actorId,
          action: 'CUSTOM_DOMAIN_ACTIVATED',
          entityType: 'CustomDomain',
          entityId: id,
          details: { domain: record.domain, forceOverride },
        },
        tx,
      );

      return dom;
    });

    metadataCache.invalidate('domains:');
    return {
      ...updated,
      expectedTxtValue: `triplanka-verify=${updated.verificationToken}`,
      proxySnippets: buildProxySnippets(updated.domain),
    };
  }

  async setPrimary(id: string, actorId: string) {
    const record = await prisma.customDomain.findUnique({ where: { id } });
    if (!record) throw new NotFoundError('Custom domain not found');
    if (record.status !== 'ACTIVE') {
      throw new ValidationError('Only an ACTIVE custom domain can be set as primary.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.customDomain.updateMany({
        where: { isPrimary: true },
        data: { isPrimary: false },
      });
      const dom = await tx.customDomain.update({
        where: { id },
        data: { isPrimary: true },
      });
      await writeAuditLog(
        {
          actorId,
          action: 'CUSTOM_DOMAIN_PRIMARY_SET',
          entityType: 'CustomDomain',
          entityId: id,
          details: { domain: record.domain },
        },
        tx,
      );
      return dom;
    });

    metadataCache.invalidate('domains:');
    return {
      ...updated,
      expectedTxtValue: `triplanka-verify=${updated.verificationToken}`,
      proxySnippets: buildProxySnippets(updated.domain),
    };
  }

  async deactivate(id: string, actorId: string) {
    const record = await prisma.customDomain.findUnique({ where: { id } });
    if (!record) throw new NotFoundError('Custom domain not found');

    const updated = await prisma.customDomain.update({
      where: { id },
      data: { status: 'DISABLED', isPrimary: false },
    });
    await writeAuditLog({
      actorId,
      action: 'CUSTOM_DOMAIN_DEACTIVATED',
      entityType: 'CustomDomain',
      entityId: id,
      details: { domain: record.domain },
    });
    metadataCache.invalidate('domains:');
    return updated;
  }

  async remove(id: string, actorId: string) {
    const record = await prisma.customDomain.findUnique({ where: { id } });
    if (!record) throw new NotFoundError('Custom domain not found');
    await prisma.customDomain.delete({ where: { id } });
    await writeAuditLog({
      actorId,
      action: 'CUSTOM_DOMAIN_DELETED',
      entityType: 'CustomDomain',
      entityId: id,
      details: { domain: record.domain },
    });
    metadataCache.invalidate('domains:');
    return { deleted: true };
  }

  async isAllowedCorsOrigin(origin: string): Promise<boolean> {
    let activeHosts = metadataCache.get<string[]>('domains:active');
    if (!activeHosts) {
      const rows = await prisma.customDomain.findMany({
        where: { status: 'ACTIVE' },
        select: { domain: true },
      });
      activeHosts = rows.map((r) => r.domain);
      metadataCache.set('domains:active', activeHosts, 30_000);
    }

    try {
      const url = new URL(origin);
      return activeHosts.includes(url.hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  async resolvePublicHost(host: string) {
    const clean = host.trim().toLowerCase().replace(/:\d+$/, '');
    const match = await prisma.customDomain.findFirst({
      where: { domain: clean, status: 'ACTIVE' },
      select: { id: true, domain: true, isPrimary: true, status: true, activatedAt: true },
    });
    const primary = await prisma.customDomain.findFirst({
      where: { isPrimary: true, status: 'ACTIVE' },
      select: { domain: true },
    });
    return {
      matchedDomain: match,
      primaryDomain: primary?.domain ?? null,
    };
  }
}

export const domainsService = new DomainsService();
