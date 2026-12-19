import { z } from 'zod';

export const createRoleSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_]/g, '_')),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  permissionCodes: z.array(z.string()).default([]),
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().optional(),
  permissionCodes: z.array(z.string()).optional(),
});
