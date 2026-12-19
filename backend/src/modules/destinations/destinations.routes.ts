import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { destinationsService } from './destinations.service.js';

const router = Router();

const destinationSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2).max(120),
  province: z.string().optional(),
  region: z.string().optional(),
  summary: z.string().min(5),
  description: z.string().min(5),
  imageUrl: z.string().min(1),
  highlights: z.array(z.string()).optional(),
  bestSeason: z.string().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const tourPackageSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(150),
  category: z.string().trim().min(2).max(50),
  durationDays: z.coerce.number().int().min(1),
  durationLabel: z.string().trim().min(2),
  basePriceUsd: z.coerce.number().nonnegative(),
  basePriceLkr: z.coerce.number().nonnegative(),
  imageUrl: z.string().min(1),
  summary: z.string().min(5),
  description: z.string().min(5),
  highlights: z.array(z.string()).optional(),
  inclusions: z.array(z.string()).optional(),
  exclusions: z.array(z.string()).optional(),
  sampleItinerary: z.array(z.unknown()).optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true';
    return sendSuccess(res, await destinationsService.listDestinations(includeInactive));
  } catch (err) {
    return next(err);
  }
});

router.get('/packages', async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true';
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    return sendSuccess(res, await destinationsService.listTourPackages(includeAll, category));
  } catch (err) {
    return next(err);
  }
});

router.get('/packages/:slug', async (req, res, next) => {
  try {
    return sendSuccess(res, await destinationsService.getTourPackageBySlug(String(req.params.slug)));
  } catch (err) {
    return next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    return sendSuccess(res, await destinationsService.getDestinationBySlug(String(req.params.slug)));
  } catch (err) {
    return next(err);
  }
});

router.use(authenticate(), requireModule('destinations'));

router.post('/', requirePermissions('destinations.manage'), validateBody(destinationSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await destinationsService.upsertDestination(req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/attractions', requirePermissions('destinations.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await destinationsService.createAttraction(String(req.params.id), req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/packages', requirePermissions('destinations.manage'), validateBody(tourPackageSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await destinationsService.upsertTourPackage(req.body), 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
