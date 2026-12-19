import { z } from 'zod';

const DOMAIN_REGEX = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

export function normalizeDomainHost(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

export const createDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(3)
    .max(253)
    .transform(normalizeDomainHost)
    .refine((val) => DOMAIN_REGEX.test(val), {
      message: 'Enter a valid domain name (e.g. tours.youragency.com or youragency.com)',
    }),
  expectedTarget: z.string().trim().min(3).max(253).default('app.triplanka.com'),
});

export const activateDomainSchema = z.object({
  forceOverride: z.boolean().default(false),
});
