import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';

export function calculateQuotationTotals(params: {
  items: Array<{ quantity: number; unitPrice: number }>;
  discountAmount: number;
  taxAmount: number;
  exchangeRateToLkr: number;
}) {
  const computedItems = params.items.map((item) => {
    const totalPrice = Number((item.quantity * item.unitPrice).toFixed(2));
    return { ...item, totalPrice };
  });
  const subtotalAmount = Number(
    computedItems.reduce((sum, i) => sum + i.totalPrice, 0).toFixed(2),
  );
  const totalAmount = Number(
    Math.max(0, subtotalAmount - params.discountAmount + params.taxAmount).toFixed(2),
  );
  const totalAmountLkr = Number((totalAmount * params.exchangeRateToLkr).toFixed(2));

  return { computedItems, subtotalAmount, totalAmount, totalAmountLkr };
}

export class QuotationsService {
  async list(user: AuthUser) {
    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
    );

    return prisma.quotation.findMany({
      where: isStaff ? {} : { travelRequest: { traveler: { userId: user.id } }, status: { not: 'DRAFT' } },
      include: {
        travelRequest: {
          include: {
            traveler: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          },
        },
        items: { orderBy: { sortOrder: 'asc' } },
        booking: { select: { id: true, bookingReference: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string, user: AuthUser) {
    const q = await prisma.quotation.findUnique({
      where: { id },
      include: {
        travelRequest: {
          include: {
            traveler: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, country: true } } } },
          },
        },
        items: { orderBy: { sortOrder: 'asc' } },
        booking: true,
      },
    });
    if (!q) throw new NotFoundError('Quotation not found');

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
    );
    if (!isStaff && q.travelRequest.traveler.userId !== user.id) {
      throw new ForbiddenError('Access denied');
    }

    if (!isStaff && q.status === 'SENT') {
      await prisma.quotation.update({
        where: { id },
        data: { status: 'VIEWED', viewedAt: new Date() },
      });
    }

    return q;
  }

  async create(
    input: {
      travelRequestId: string;
      currencyCode: string;
      discountAmount: number;
      taxAmount: number;
      validUntil?: string | null;
      notes?: string | null;
      termsAndConditions?: string | null;
      items: Array<{ category: string; title: string; description?: string | null; quantity: number; unitPrice: number }>;
    },
    actorId: string,
  ) {
    const tr = await prisma.travelRequest.findUnique({
      where: { id: input.travelRequestId },
      include: { traveler: { include: { user: true } } },
    });
    if (!tr) throw new NotFoundError('Travel request not found');

    const rateRecord = await prisma.exchangeRate.findFirst({
      where: { currencyCode: input.currencyCode, isCurrent: true },
    });
    const exchangeRateToLkr = rateRecord ? Number(rateRecord.rateToLkr) : input.currencyCode === 'LKR' ? 1 : 300;

    const totals = calculateQuotationTotals({
      items: input.items,
      discountAmount: input.discountAmount,
      taxAmount: input.taxAmount,
      exchangeRateToLkr,
    });

    const existingCount = await prisma.quotation.count({ where: { travelRequestId: input.travelRequestId } });
    const totalGlobalCount = await prisma.quotation.count();
    const quotationNumber = `QT-${new Date().getFullYear()}-${String(totalGlobalCount + 1).padStart(4, '0')}-V${existingCount + 1}`;

    const quotation = await prisma.$transaction(async (tx) => {
      const q = await tx.quotation.create({
        data: {
          quotationNumber,
          travelRequestId: input.travelRequestId,
          createdById: actorId,
          version: existingCount + 1,
          status: 'DRAFT',
          currencyCode: input.currencyCode,
          exchangeRateToLkr,
          subtotalAmount: totals.subtotalAmount,
          discountAmount: input.discountAmount,
          taxAmount: input.taxAmount,
          totalAmount: totals.totalAmount,
          totalAmountLkr: totals.totalAmountLkr,
          validUntil: input.validUntil ? new Date(input.validUntil) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          notes: input.notes ?? null,
          termsAndConditions: input.termsAndConditions ?? null,
          items: {
            create: input.items.map((item, idx) => ({
              category: item.category,
              title: item.title,
              description: item.description ?? null,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: totals.computedItems[idx].totalPrice,
              sortOrder: idx + 1,
            })),
          },
        },
        include: { items: true },
      });

      await writeAuditLog({ actorId, action: 'QUOTATION_CREATED', entityType: 'Quotation', entityId: q.id }, tx);
      return q;
    });

    return quotation;
  }

  async sendQuotation(id: string, actorId: string) {
    const q = await prisma.quotation.findUnique({
      where: { id },
      include: { travelRequest: { include: { traveler: { include: { user: true } } } } },
    });
    if (!q) throw new NotFoundError('Quotation not found');

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.quotation.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date() },
      });
      await tx.travelRequest.update({
        where: { id: q.travelRequestId },
        data: { status: 'QUOTATION_SENT' },
      });
      await writeAuditLog({ actorId, action: 'QUOTATION_SENT', entityType: 'Quotation', entityId: id }, tx);
      return saved;
    });

    await notificationService.dispatch({
      userId: q.travelRequest.traveler.userId,
      eventKey: 'QUOTATION_GENERATED',
      email: q.travelRequest.traveler.user.email,
      variables: { quotationNumber: q.quotationNumber },
      linkUrl: `/portal/quotations/${q.id}`,
    });

    return updated;
  }

  async respond(id: string, user: AuthUser, action: 'ACCEPT' | 'REJECT', notes?: string) {
    const q = await prisma.quotation.findUnique({
      where: { id },
      include: {
        travelRequest: { include: { traveler: true, itineraries: { take: 1, orderBy: { createdAt: 'desc' } } } },
      },
    });
    if (!q) throw new NotFoundError('Quotation not found');

    const isStaff = user.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER'].includes(r));
    if (!isStaff && q.travelRequest.traveler.userId !== user.id) {
      throw new ForbiddenError('You can only respond to your own quotations.');
    }
    if (!['SENT', 'VIEWED'].includes(q.status)) {
      throw new ValidationError(`Quotation cannot be ${action.toLowerCase()}ed from status ${q.status}.`);
    }

    const result = await prisma.$transaction(async (tx) => {
      const nextStatus = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
      const updated = await tx.quotation.update({
        where: { id },
        data: { status: nextStatus, respondedAt: new Date(), notes: notes ?? q.notes },
      });

      if (action === 'ACCEPT') {
        await tx.travelRequest.update({
          where: { id: q.travelRequestId },
          data: { status: 'APPROVED' },
        });

        const existingBooking = await tx.booking.findUnique({ where: { quotationId: q.id } });
        if (!existingBooking) {
          const bkCount = await tx.booking.count();
          const bookingReference = `BK-${new Date().getFullYear()}-${String(bkCount + 1).padStart(4, '0')}`;
          await tx.booking.create({
            data: {
              bookingReference,
              travelerId: q.travelRequest.travelerId,
              travelRequestId: q.travelRequestId,
              quotationId: q.id,
              itineraryId: q.travelRequest.itineraries[0]?.id ?? null,
              status: 'PENDING',
              startDate: q.travelRequest.arrivalDate,
              endDate: q.travelRequest.departureDate,
              pickupLocation: q.travelRequest.arrivalAirport,
              dropoffLocation: q.travelRequest.arrivalAirport,
              currencyCode: q.currencyCode,
              totalAmount: q.totalAmount,
              totalAmountLkr: q.totalAmountLkr,
              statusHistory: {
                create: {
                  fromStatus: null,
                  toStatus: 'PENDING',
                  changedBy: user.email,
                  notes: `Created automatically upon acceptance of quotation ${q.quotationNumber}`,
                },
              },
            },
          });
        }
      }

      await writeAuditLog({ actorId: user.id, action: `QUOTATION_${nextStatus}`, entityType: 'Quotation', entityId: id }, tx);
      return updated;
    });

    if (action === 'ACCEPT' && q.createdById) {
      await notificationService.dispatch({
        userId: q.createdById,
        eventKey: 'QUOTATION_APPROVED',
        variables: { quotationNumber: q.quotationNumber },
        linkUrl: `/admin/bookings`,
      });
    }

    return result;
  }
}

export const quotationsService = new QuotationsService();
