import { z } from 'zod';

export const createVehicleSchema = z.object({
  registrationNumber: z.string().trim().min(2).max(40).toUpperCase(),
  category: z.enum(['SEDAN', 'SUV', 'LUXURY', 'VAN', 'MINI_BUS', 'BUS']),
  brand: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  manufacturingYear: z.coerce.number().int().min(1990).max(2035),
  passengerCapacity: z.coerce.number().int().min(1).max(60),
  luggageCapacity: z.coerce.number().int().min(0).max(80),
  fuelType: z.string().trim().min(2).max(30),
  currentMileageKm: z.coerce.number().int().nonnegative().default(0),
  insuranceProvider: z.string().max(120).optional(),
  insurancePolicyNo: z.string().max(80).optional(),
  insuranceExpiry: z.string().nullable().optional(),
  revenueLicenseNo: z.string().max(80).optional(),
  revenueLicenseExpiry: z.string().nullable().optional(),
  imageUrls: z.array(z.string()).default([]),
  status: z.enum(['AVAILABLE', 'ASSIGNED', 'ON_TRIP', 'UNDER_MAINTENANCE', 'INACTIVE']).default('AVAILABLE'),
  notes: z.string().max(1000).optional(),
  customFields: z.record(z.unknown()).default({}),
});

export const updateVehicleSchema = createVehicleSchema.partial();

export const maintenanceSchema = z.object({
  serviceType: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(500),
  serviceDate: z.string(),
  nextDueDate: z.string().nullable().optional(),
  mileageAtService: z.coerce.number().int().nonnegative().optional(),
  costLkr: z.coerce.number().nonnegative().default(0),
  vendor: z.string().max(120).optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED']).default('COMPLETED'),
});

export const assignVehicleSchema = z.object({
  bookingId: z.string().uuid(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  notes: z.string().max(500).optional(),
});
