import { z } from 'zod';

const activitySchema = z.object({
  attractionId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().max(1000).nullable().optional(),
  startTime: z.string().max(20).nullable().optional(),
  durationMinutes: z.coerce.number().int().positive().nullable().optional(),
  location: z.string().max(160).nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
});

const daySchema = z.object({
  dayNumber: z.coerce.number().int().min(1),
  date: z.string().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  destinationId: z.string().uuid().nullable().optional(),
  accommodationName: z.string().max(160).nullable().optional(),
  accommodationDetails: z.string().max(500).nullable().optional(),
  restaurantSuggestions: z.string().max(500).nullable().optional(),
  transportNotes: z.string().max(500).nullable().optional(),
  estimatedDriveHours: z.coerce.number().nonnegative().nullable().optional(),
  estimatedDistanceKm: z.coerce.number().int().nonnegative().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  activities: z.array(activitySchema).default([]),
});

export const upsertItinerarySchema = z.object({
  travelRequestId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  isTemplate: z.boolean().default(false),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  totalDays: z.coerce.number().int().min(1),
  estimatedDistanceKm: z.coerce.number().int().nonnegative().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  tourGuideName: z.string().max(120).nullable().optional(),
  status: z.enum(['DRAFT', 'SHARED', 'APPROVED']).default('DRAFT'),
  days: z.array(daySchema).default([]),
});
