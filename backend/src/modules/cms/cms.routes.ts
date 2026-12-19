import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { cmsService } from './cms.service.js';

const router = Router();

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().max(40).optional(),
  subject: z.string().max(160).optional(),
  message: z.string().trim().min(5).max(3000),
  source: z.enum(['website', 'support_portal']).optional(),
});

// Public CMS endpoints
router.get('/public/bundle', async (_req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.getPublicBundle());
  } catch (err) {
    return next(err);
  }
});

router.get('/public/pages/:slug', async (req, res, next) => {
  try {
    const preview = req.query.preview === 'true';
    return sendSuccess(res, await cmsService.getPublicPage(String(req.params.slug), preview));
  } catch (err) {
    return next(err);
  }
});

router.post('/public/inquiries', authenticate(true), validateBody(inquirySchema), async (req, res, next) => {
  try {
    return sendSuccess(
      res,
      await cmsService.submitContactInquiry({ ...req.body, userId: req.user?.id }),
      201,
    );
  } catch (err) {
    return next(err);
  }
});

// Protected CMS Admin endpoints
router.use(authenticate(), requireModule('cms'));

router.get('/pages', requirePermissions('cms.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.listPages());
  } catch (err) {
    return next(err);
  }
});

router.put('/pages/:slug', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    const publish = req.query.publish === 'true';
    return sendSuccess(res, await cmsService.savePageDraft(String(req.params.slug), req.body, req.user!.id, publish));
  } catch (err) {
    return next(err);
  }
});

router.post('/pages/:slug/publish', requirePermissions('cms.publish'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.publishPage(String(req.params.slug), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.get('/testimonials', requirePermissions('cms.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.listTestimonials(true));
  } catch (err) {
    return next(err);
  }
});

router.post('/testimonials', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.upsertTestimonial(req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.delete('/testimonials/:id', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.deleteTestimonial(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.get('/faqs', requirePermissions('cms.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.listFaqs(true));
  } catch (err) {
    return next(err);
  }
});

router.post('/faqs', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.upsertFaq(req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.delete('/faqs/:id', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.deleteFaq(String(req.params.id)));
  } catch (err) {
    return next(err);
  }
});

router.get('/media', requirePermissions('cms.read'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.listMedia(typeof req.query.category === 'string' ? req.query.category : undefined));
  } catch (err) {
    return next(err);
  }
});

router.post('/media', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.createMedia(req.body), 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/inquiries', requirePermissions('cms.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.listContactInquiries());
  } catch (err) {
    return next(err);
  }
});

router.patch('/inquiries/:id', requirePermissions('cms.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await cmsService.updateInquiryStatus(String(req.params.id), String(req.body.status)));
  } catch (err) {
    return next(err);
  }
});

export default router;
