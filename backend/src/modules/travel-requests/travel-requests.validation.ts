import { z } from 'zod';

export const createTravelRequestSchema = z.object({
  tourPackageId: z.string().uuid().optional(),
  arrivalDate: z.string().min(4),
  departureDate: z.string().min(4),
  arrivalAirport: z.string().default('CMB - Bandaranaike International Airport'),
  arrivalFlightNumber: z.string().max(40).optional(),
  adultsCount: z.coerce.number().int().min(1).max(100).default(2),
  childrenCount: z.coerce.number().int().min(0).max(50).default(0),
  preferredVehicleType: z.string().optional(),
  accommodationPref: z.string().optional(),
  budgetRange: z.string().optional(),
  budgetCurrency: z.string().default('USD'),
  travelInterests: z.array(z.string()).default([]),
  destinationIds: z.array(z.string().uuid()).default([]),
  specialRequirements: z.string().max(2000).optional(),
  additionalNotes: z.string().max(2000).optional(),
  customFields: z.record(z.unknown()).default({}),
  saveAsDraft: z.boolean().default(false),
});

export const transitionRequestSchema = z.object({
  toStatus: z.string().min(2),
  comment: z.string().max(1000).optional(),
});

export const assignRequestSchema = z.object({
  assignedToId: z.string().uuid(),
});

export const commentRequestSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  isInternal: z.boolean().default(false),
});
