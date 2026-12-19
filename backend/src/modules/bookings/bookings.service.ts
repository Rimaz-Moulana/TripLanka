import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../common/errors.js';
import { buildPaginationMeta, parsePagination } from '../../common/response.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';

const ALLOWED_BOOKING_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export class BookingsService {
  async list(user: AuthUser, query: Record<string, unknown>) {
    const { page, limit, skip, search } = parsePagination(query);
    const status = typeof query.status === 'string' && query.status ? query.status : undefined;

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT', 'TOUR_GUIDE'].includes(r),
    );

    const where: Prisma.BookingWhereInput = {
      ...(status ? { status } : {}),
      ...(!isStaff ? { traveler: { userId: user.id } } : {}),
      ...(search
        ? {
            OR: [
              { bookingReference: { contains: search, mode: 'insensitive' } },
              { traveler: { user: { firstName: { contains: search, mode: 'insensitive' } } } },
              { traveler: { user: { lastName: { contains: search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'desc' },
        include: {
          traveler: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } } },
          itinerary: { select: { id: true, title: true, totalDays: true } },
          vehicleAssignments: { where: { status: { not: 'CANCELLED' } }, include: { vehicle: true } },
          driverAssignments: { where: { status: { not: 'CANCELLED' } }, include: { driver: true } },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, meta: buildPaginationMeta(page, limit, total) };
  }

  async getById(id: string, user: AuthUser) {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        traveler: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, country: true } } } },
        travelRequest: true,
        quotation: { include: { items: true } },
        itinerary: { include: { days: { orderBy: { dayNumber: 'asc' }, include: { activities: { orderBy: { sortOrder: 'asc' } }, destination: true } } } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        vehicleAssignments: { include: { vehicle: true }, orderBy: { createdAt: 'desc' } },
        driverAssignments: { include: { driver: true }, orderBy: { createdAt: 'desc' } },
        payments: { orderBy: { paidAt: 'desc' } },
        refunds: { orderBy: { refundedAt: 'desc' } },
        expenses: { orderBy: { expenseDate: 'desc' } },
      },
    });
    if (!booking) throw new NotFoundError('Booking not found');

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT', 'TOUR_GUIDE'].includes(r),
    );
    if (!isStaff && booking.traveler.userId !== user.id) {
      throw new ForbiddenError('Access denied');
    }

    return booking;
  }

  async transitionStatus(id: string, toStatus: string, user: AuthUser, notes?: string) {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { traveler: { include: { user: true } } },
    });
    if (!booking) throw new NotFoundError('Booking not found');

    const allowed = ALLOWED_BOOKING_TRANSITIONS[booking.status] ?? [];
    if (!allowed.includes(toStatus) && !user.roles.includes('SUPER_ADMIN')) {
      throw new ValidationError(`Cannot transition booking from ${booking.status} to ${toStatus}.`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.booking.update({
        where: { id },
        data: { status: toStatus },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus,
          changedBy: user.email,
          notes: notes ?? null,
        },
      });

      if (booking.travelRequestId) {
        const mappedReqStatus =
          toStatus === 'CONFIRMED'
            ? 'CONFIRMED'
            : toStatus === 'IN_PROGRESS'
            ? 'IN_PROGRESS'
            : toStatus === 'COMPLETED'
            ? 'COMPLETED'
            : toStatus === 'CANCELLED'
            ? 'CANCELLED'
            : null;
        if (mappedReqStatus) {
          await tx.travelRequest.update({
            where: { id: booking.travelRequestId },
            data: { status: mappedReqStatus },
          });
        }
      }

      if (toStatus === 'COMPLETED' || toStatus === 'CANCELLED') {
        const targetAssignStatus = toStatus === 'COMPLETED' ? 'COMPLETED' : 'CANCELLED';
        const activeVeh = await tx.vehicleAssignment.findMany({
          where: { bookingId: id, status: { in: ['ASSIGNED', 'ON_TRIP'] } },
        });
        await tx.vehicleAssignment.updateMany({
          where: { bookingId: id, status: { in: ['ASSIGNED', 'ON_TRIP'] } },
          data: { status: targetAssignStatus },
        });
        for (const va of activeVeh) {
          await tx.vehicle.update({
            where: { id: va.vehicleId },
            data: { status: 'AVAILABLE' },
          });
        }
        await tx.driverAssignment.updateMany({
          where: { bookingId: id, status: { in: ['ASSIGNED', 'ACCEPTED', 'ON_TRIP'] } },
          data: { status: targetAssignStatus, ...(toStatus === 'COMPLETED' ? { completedAt: new Date() } : {}) },
        });
      }

      await writeAuditLog(
        {
          actorId: user.id,
          action: 'BOOKING_STATUS_CHANGED',
          entityType: 'Booking',
          entityId: id,
          details: { fromStatus: booking.status, toStatus, notes },
        },
        tx,
      );

      return saved;
    });

    if (toStatus === 'CONFIRMED' || toStatus === 'COMPLETED' || toStatus === 'CANCELLED') {
      const eventKey =
        toStatus === 'CONFIRMED'
          ? 'BOOKING_CONFIRMED'
          : toStatus === 'COMPLETED'
          ? 'TRIP_COMPLETED'
          : 'BOOKING_CANCELLED';
      await notificationService.dispatch({
        userId: booking.traveler.userId,
        eventKey,
        email: booking.traveler.user.email,
        variables: {
          bookingReference: booking.bookingReference,
          startDate: booking.startDate.toISOString().slice(0, 10),
        },
        linkUrl: `/portal/bookings/${booking.id}`,
      });
    }

    return updated;
  }

  async submitFeedback(id: string, user: AuthUser, rating: number, feedback: string) {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { traveler: true },
    });
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.traveler.userId !== user.id) {
      throw new ForbiddenError('You can only review your own completed trips.');
    }

    return prisma.booking.update({
      where: { id },
      data: { travelerRating: rating, travelerFeedback: feedback },
    });
  }
}

export const bookingsService = new BookingsService();
