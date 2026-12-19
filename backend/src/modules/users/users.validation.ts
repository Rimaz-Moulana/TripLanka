import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional(),
  country: z.string().trim().max(100).optional(),
  roleCodes: z.array(z.string()).min(1),
  status: z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().trim().min(2).max(80).optional(),
  lastName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
  status: z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  roleCodes: z.array(z.string()).min(1).optional(),
});

export const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(8).max(128),
});
