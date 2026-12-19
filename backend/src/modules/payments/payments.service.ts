import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';

export const createPaymentSchema = z.object({
  bookingId: z.string().uuid(),
  paymentType: z.enum(['ADVANCE', 'BALANCE', 'FULL']),
  paymentMethod: z.enum(['BANK_TRANSFER', 'CARD_OFFLINE', 'CASH', 'ONLINE_GATEWAY']),
  amount: z.coerce.number().positive(),
  currencyCode: z.string().default('USD'),
  referenceNo: z.string().max(120).optional(),
  paidAt: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const createRefundSchema = z.object({
  bookingId: z.string().uuid(),
  paymentId: z.string().uuid().optional(),
  amount: z.coerce.number().positive(),
  currencyCode: z.string().default('USD'),
  reason: z.string().trim().min(3).max(500),
});

export class PaymentsService {
  async list(user: AuthUser) {
    const isStaff = user.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'FINANCE_OFFICER'].includes(r));
    return prisma.payment.findMany({
      where: isStaff ? {} : { booking: { traveler: { userId: user.id } } },
      include: {
        booking: {
          select: {
            id: true,
            bookingReference: true,
            totalAmountLkr: true,
            paidAmountLkr: true,
            traveler: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          },
        },
      },
      orderBy: { paidAt: 'desc' },
    });
  }

  async recordPayment(input: z.infer<typeof createPaymentSchema>, actor: AuthUser) {
    if (input.paymentMethod === 'ONLINE_GATEWAY') {
      throw new ValidationError('Online payment gateway is not configured. Please record verified Bank Transfer, Card Terminal, or Cash payments.');
    }

    const booking = await prisma.booking.findUnique({
      where: { id: input.bookingId },
      include: { traveler: { include: { user: true } } },
    });
    if (!booking) throw new NotFoundError('Booking not found');

    const rateRec = await prisma.exchangeRate.findFirst({
      where: { currencyCode: input.currencyCode, isCurrent: true },
    });
    const rate = rateRec ? Number(rateRec.rateToLkr) : input.currencyCode === 'LKR' ? 1 : 300;
    const amountLkr = Number((input.amount * rate).toFixed(2));

    const count = await prisma.payment.count();
    const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const payment = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.create({
        data: {
          receiptNumber,
          bookingId: input.bookingId,
          recordedById: actor.id,
          paymentType: input.paymentType,
          paymentMethod: input.paymentMethod,
          status: 'COMPLETED',
          amount: input.amount,
          currencyCode: input.currencyCode,
          exchangeRateToLkr: rate,
          amountLkr,
          referenceNo: input.referenceNo ?? null,
          paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
          notes: input.notes ?? null,
        },
      });

      const nextPaidLkr = Number(booking.paidAmountLkr) + amountLkr;
      await tx.booking.update({
        where: { id: input.bookingId },
        data: { paidAmountLkr: nextPaidLkr },
      });

      await writeAuditLog(
        {
          actorId: actor.id,
          action: 'PAYMENT_RECORDED',
          entityType: 'Payment',
          entityId: p.id,
          details: { receiptNumber, amount: input.amount, currencyCode: input.currencyCode, amountLkr },
        },
        tx,
      );

      return p;
    });

    await notificationService.dispatch({
      userId: booking.traveler.userId,
      eventKey: 'PAYMENT_RECEIVED',
      email: booking.traveler.user.email,
      variables: {
        receiptNumber,
        amount: input.amount,
        currencyCode: input.currencyCode,
        bookingReference: booking.bookingReference,
      },
      linkUrl: `/portal/bookings/${booking.id}`,
    });

    return payment;
  }

  async recordRefund(input: z.infer<typeof createRefundSchema>, actor: AuthUser) {
    const booking = await prisma.booking.findUnique({ where: { id: input.bookingId } });
    if (!booking) throw new NotFoundError('Booking not found');

    const rateRec = await prisma.exchangeRate.findFirst({
      where: { currencyCode: input.currencyCode, isCurrent: true },
    });
    const rate = rateRec ? Number(rateRec.rateToLkr) : input.currencyCode === 'LKR' ? 1 : 300;
    const amountLkr = Number((input.amount * rate).toFixed(2));

    if (amountLkr > Number(booking.paidAmountLkr)) {
      throw new ForbiddenError('Refund amount cannot exceed total paid amount on this booking.');
    }

    return prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          bookingId: input.bookingId,
          paymentId: input.paymentId ?? null,
          amount: input.amount,
          currencyCode: input.currencyCode,
          amountLkr,
          reason: input.reason,
          status: 'PROCESSED',
        },
      });
      await tx.booking.update({
        where: { id: input.bookingId },
        data: { paidAmountLkr: Math.max(0, Number(booking.paidAmountLkr) - amountLkr) },
      });
      await writeAuditLog(
        {
          actorId: actor.id,
          action: 'REFUND_RECORDED',
          entityType: 'Refund',
          entityId: refund.id,
          details: { amountLkr, reason: input.reason },
        },
        tx,
      );
      return refund;
    });
  }

  async listRefunds() {
    return prisma.refund.findMany({
      include: { booking: { select: { bookingReference: true } } },
      orderBy: { refundedAt: 'desc' },
    });
  }
}

export const paymentsService = new PaymentsService();
