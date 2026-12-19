import { z } from 'zod';

export const createDriverSchema = z.object({
  userId: z.string().uuid().nullable().optional(),
  createUserAccount: z.boolean().default(false),
  password: z.string().min(8).optional(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().toLowerCase().nullable().optional(),
  address: z.string().max(300).nullable().optional(),
  profileImageUrl: z.string().nullable().optional(),
  licenseNumber: z.string().trim().min(3).max(60),
  licenseExpiry: z.string(),
  languages: z.array(z.string()).default(['English', 'Sinhala']),
  experienceYears: z.coerce.number().int().min(0).max(60).default(1),
  emergencyContact: z.string().max(120).nullable().optional(),
  employmentStatus: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE']).default('ACTIVE'),
  isAvailable: z.boolean().default(true),
  notes: z.string().max(1000).nullable().optional(),
  customFields: z.record(z.unknown()).default({}),
});

export const updateDriverSchema = createDriverSchema.partial();

export const assignDriverSchema = z.object({
  bookingId: z.string().uuid(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  pickupLocation: z.string().max(250).optional(),
});

export const driverTripStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'ON_TRIP', 'COMPLETED']),
  driverNotes: z.string().max(1000).optional(),
});

export const driverAvailabilitySchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  status: z.enum(['AVAILABLE', 'UNAVAILABLE', 'LEAVE']),
  reason: z.string().max(300).optional(),
});
