import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import { requireModule } from '../../middleware/moduleGuard.js';
import { validateBody } from '../../middleware/validate.js';
import { sendSuccess } from '../../common/response.js';
import { writeAuditLog } from '../../common/audit.js';

const router = Router();
router.use(authenticate(), requireModule('finance'));

const createExpenseSchema = z.object({
  category: z.enum(['VEHICLE', 'DRIVER', 'ACCOMMODATION', 'FUEL', 'TOLL', 'OPERATIONAL']),
  bookingId: z.string().uuid().nullable().optional(),
  vehicleId: z.string().uuid().nullable().optional(),
  driverId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().max(500).nullable().optional(),
  amount: z.coerce.number().positive(),
  currencyCode: z.string().default('LKR'),
  expenseDate: z.string().optional(),
});

router.get('/', requirePermissions('expenses.read'), async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' && req.query.category ? req.query.category : undefined;
    const items = await prisma.expense.findMany({
      where: category ? { category } : {},
      include: {
        vehicle: { select: { registrationNumber: true, brand: true, model: true } },
        driver: { select: { fullName: true } },
        booking: { select: { bookingReference: true } },
      },
      orderBy: { expenseDate: 'desc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermissions('expenses.manage'), validateBody(createExpenseSchema), async (req, res, next) => {
  try {
    const rateRec = await prisma.exchangeRate.findFirst({
      where: { currencyCode: req.body.currencyCode, isCurrent: true },
    });
    const rate = rateRec ? Number(rateRec.rateToLkr) : req.body.currencyCode === 'LKR' ? 1 : 300;
    const amountLkr = Number((req.body.amount * rate).toFixed(2));

    const expense = await prisma.expense.create({
      data: {
        category: req.body.category,
        bookingId: req.body.bookingId ?? null,
        vehicleId: req.body.vehicleId ?? null,
        driverId: req.body.driverId ?? null,
        recordedById: req.user!.id,
        title: req.body.title,
        description: req.body.description ?? null,
        amount: req.body.amount,
        currencyCode: req.body.currencyCode,
        amountLkr,
        expenseDate: req.body.expenseDate ? new Date(req.body.expenseDate) : new Date(),
      },
    });
    await writeAuditLog({ actorId: req.user!.id, action: 'EXPENSE_CREATED', entityType: 'Expense', entityId: expense.id });
    return sendSuccess(res, expense, 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
