import { z } from 'zod';

export const quotationItemSchema = z.object({
  category: z.enum(['VEHICLE', 'DRIVER', 'ACCOMMODATION', 'ACTIVITY', 'TOUR_GUIDE', 'OTHER']),
  title: z.string().trim().min(2).max(160),
  description: z.string().max(500).nullable().optional(),
  quantity: z.coerce.number().positive().default(1),
  unitPrice: z.coerce.number().nonnegative(),
});

export const createQuotationSchema = z.object({
  travelRequestId: z.string().uuid(),
  currencyCode: z.string().default('USD'),
  discountAmount: z.coerce.number().nonnegative().default(0),
  taxAmount: z.coerce.number().nonnegative().default(0),
  validUntil: z.string().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  termsAndConditions: z.string().max(2000).nullable().optional(),
  items: z.array(quotationItemSchema).min(1),
});

export const respondQuotationSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
  notes: z.string().max(1000).optional(),
});
