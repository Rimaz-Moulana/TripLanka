import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { domainsService } from './domains.service.js';
import { activateDomainSchema, createDomainSchema } from './domains.validation.js';

const router = Router();

// Public host resolution endpoint for reverse proxies / frontend canonical checks
router.get('/resolve', async (req, res, next) => {
  try {
    const host = String(req.query.host || req.hostname || '');
    return sendSuccess(res, await domainsService.resolvePublicHost(host));
  } catch (err) {
    return next(err);
  }
});

router.use(authenticate());

router.get('/', requirePermissions('settings.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.list());
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('settings.manage'), validateBody(createDomainSchema), async (req, res, next) => {
  try {
    return sendSuccess(
      res,
      await domainsService.create(req.body.domain, req.body.expectedTarget, req.user!.id),
      201,
    );
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/verify', requirePermissions('settings.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.verifyDns(String(req.params.id), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/activate', requirePermissions('settings.manage'), validateBody(activateDomainSchema), async (req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.activate(String(req.params.id), req.body.forceOverride, req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/primary', requirePermissions('settings.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.setPrimary(String(req.params.id), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/deactivate', requirePermissions('settings.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.deactivate(String(req.params.id), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requirePermissions('settings.manage'), async (req, res, next) => {
  try {
    return sendSuccess(res, await domainsService.remove(String(req.params.id), req.user!.id));
  } catch (err) {
    return next(err);
  }
});

export default router;
