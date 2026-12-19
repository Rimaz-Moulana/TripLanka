import { Router } from 'express';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { sendSuccess } from '../../common/response.js';
import { reportsService } from './reports.service.js';

const router = Router();
router.use(authenticate());

router.get('/summary', requirePermissions('reports.read'), async (_req, res, next) => {
  try {
    return sendSuccess(res, await reportsService.getDashboardSummary());
  } catch (err) {
    return next(err);
  }
});

router.get('/audit-logs', requirePermissions('audit.read'), async (req, res, next) => {
  try {
    const limit = Math.min(200, Number(req.query.limit) || 100);
    return sendSuccess(res, await reportsService.getAuditLogs(limit));
  } catch (err) {
    return next(err);
  }
});

router.get('/:key', requireModule('reports'), requirePermissions('reports.read'), async (req, res, next) => {
  try {
    const result = await reportsService.runReport(String(req.params.key), {
      startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    });
    if (req.query.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${String(req.params.key)}.csv"`);
      return res.send(result.csv);
    }
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
});

export default router;
