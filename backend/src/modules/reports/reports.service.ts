import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../common/errors.js';

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}

export class ReportsService {
  async getDashboardSummary() {
    const [
      totalTravelers,
      totalRequests,
      pendingRequests,
      confirmedTrips,
      completedTrips,
      cancelledTrips,
      availableVehicles,
      totalVehicles,
      activeDrivers,
      paymentAgg,
      expenseAgg,
      recentActivities,
      expiringVehicles,
      expiringDrivers,
    ] = await Promise.all([
      prisma.traveler.count(),
      prisma.travelRequest.count(),
      prisma.travelRequest.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'PLANNING'] } } }),
      prisma.booking.count({ where: { status: { in: ['CONFIRMED', 'IN_PROGRESS'] } } }),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.vehicle.count({ where: { status: 'AVAILABLE', isOperational: true } }),
      prisma.vehicle.count(),
      prisma.driver.count({ where: { employmentStatus: 'ACTIVE', isAvailable: true } }),
      prisma.payment.aggregate({ where: { status: 'COMPLETED' }, _sum: { amountLkr: true } }),
      prisma.expense.aggregate({ _sum: { amountLkr: true } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { actor: { select: { firstName: true, lastName: true, email: true } } },
      }),
      prisma.vehicle.count({
        where: {
          OR: [
            { insuranceExpiry: { lte: new Date(Date.now() + 45 * 86400_000) } },
            { revenueLicenseExpiry: { lte: new Date(Date.now() + 45 * 86400_000) } },
          ],
        },
      }),
      prisma.driver.count({
        where: { licenseExpiry: { lte: new Date(Date.now() + 45 * 86400_000) } },
      }),
    ]);

    const totalRevenueLkr = Number(paymentAgg._sum.amountLkr ?? 0);
    const totalExpensesLkr = Number(expenseAgg._sum.amountLkr ?? 0);

    return {
      totalTravelers,
      totalRequests,
      pendingRequests,
      confirmedTrips,
      completedTrips,
      cancelledTrips,
      availableVehicles,
      totalVehicles,
      activeDrivers,
      totalRevenueLkr,
      totalExpensesLkr,
      netMarginLkr: totalRevenueLkr - totalExpensesLkr,
      expiringDocumentsCount: expiringVehicles + expiringDrivers,
      recentActivities,
    };
  }

  async runReport(reportKey: string, filters: { startDate?: string; endDate?: string; status?: string }) {
    const def = await prisma.reportDefinition.findUnique({ where: { key: reportKey } });
    if (!def) throw new NotFoundError(`Report '${reportKey}' not found`);

    const dateFilter =
      filters.startDate || filters.endDate
        ? {
            ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
            ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
          }
        : undefined;

    let rows: Record<string, unknown>[] = [];

    switch (def.dataSource) {
      case 'travel_requests': {
        const list = await prisma.travelRequest.findMany({
          where: {
            ...(filters.status ? { status: filters.status } : {}),
            ...(dateFilter ? { arrivalDate: dateFilter } : {}),
          },
          include: { traveler: { include: { user: { select: { firstName: true, lastName: true, country: true } } } } },
          orderBy: { createdAt: 'desc' },
        });
        rows = list.map((r) => ({
          referenceNumber: r.referenceNumber,
          travelerName: `${r.traveler.user.firstName} ${r.traveler.user.lastName}`,
          country: r.traveler.user.country ?? '',
          status: r.status,
          arrivalDate: r.arrivalDate.toISOString().slice(0, 10),
          travelersCount: r.travelersCount,
          budgetRange: r.budgetRange ?? '',
        }));
        break;
      }
      case 'bookings': {
        const list = await prisma.booking.findMany({
          where: {
            ...(filters.status ? { status: filters.status } : {}),
            ...(dateFilter ? { startDate: dateFilter } : {}),
          },
          include: { traveler: { include: { user: { select: { firstName: true, lastName: true } } } } },
          orderBy: { startDate: 'desc' },
        });
        rows = list.map((b) => ({
          bookingReference: b.bookingReference,
          travelerName: `${b.traveler.user.firstName} ${b.traveler.user.lastName}`,
          status: b.status,
          startDate: b.startDate.toISOString().slice(0, 10),
          endDate: b.endDate.toISOString().slice(0, 10),
          totalAmountLkr: Number(b.totalAmountLkr),
          paidAmountLkr: Number(b.paidAmountLkr),
        }));
        break;
      }
      case 'payments': {
        const list = await prisma.payment.findMany({
          where: dateFilter ? { paidAt: dateFilter } : {},
          include: { booking: { select: { bookingReference: true } } },
          orderBy: { paidAt: 'desc' },
        });
        rows = list.map((p) => ({
          receiptNumber: p.receiptNumber,
          bookingReference: p.booking.bookingReference,
          paymentType: p.paymentType,
          paymentMethod: p.paymentMethod,
          amount: Number(p.amount),
          currencyCode: p.currencyCode,
          amountLkr: Number(p.amountLkr),
          paidAt: p.paidAt.toISOString().slice(0, 10),
        }));
        break;
      }
      case 'expenses': {
        const list = await prisma.expense.findMany({
          where: dateFilter ? { expenseDate: dateFilter } : {},
          orderBy: { expenseDate: 'desc' },
        });
        rows = list.map((e) => ({
          title: e.title,
          category: e.category,
          amountLkr: Number(e.amountLkr),
          expenseDate: e.expenseDate.toISOString().slice(0, 10),
        }));
        break;
      }
      case 'vehicles': {
        const list = await prisma.vehicle.findMany({
          include: { _count: { select: { assignments: true } } },
        });
        rows = list.map((v) => ({
          registrationNumber: v.registrationNumber,
          category: v.category,
          brand: v.brand,
          model: v.model,
          status: v.status,
          assignmentCount: v._count.assignments,
        }));
        break;
      }
      case 'drivers': {
        const list = await prisma.driver.findMany({
          include: { _count: { select: { assignments: true } } },
        });
        rows = list.map((d) => ({
          fullName: d.fullName,
          licenseNumber: d.licenseNumber,
          employmentStatus: d.employmentStatus,
          assignmentCount: d._count.assignments,
          rating: Number(d.rating),
        }));
        break;
      }
      case 'destinations': {
        const list = await prisma.destination.findMany({
          include: { _count: { select: { requestDestinations: true } } },
          orderBy: { name: 'asc' },
        });
        rows = list.map((d) => ({
          name: d.name,
          province: d.province ?? '',
          requestCount: d._count.requestDestinations,
        }));
        break;
      }
      case 'outstanding_payments': {
        const list = await prisma.booking.findMany({
          where: { status: { not: 'CANCELLED' } },
          include: { traveler: { include: { user: { select: { firstName: true, lastName: true } } } } },
        });
        rows = list
          .map((b) => ({
            bookingReference: b.bookingReference,
            travelerName: `${b.traveler.user.firstName} ${b.traveler.user.lastName}`,
            totalAmountLkr: Number(b.totalAmountLkr),
            paidAmountLkr: Number(b.paidAmountLkr),
            outstandingLkr: Math.max(0, Number(b.totalAmountLkr) - Number(b.paidAmountLkr)),
          }))
          .filter((r) => r.outstandingLkr > 0);
        break;
      }
    }

    return { definition: def, rows, csv: toCsv(rows) };
  }

  async getAuditLogs(limit = 100) {
    return prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
  }
}

export const reportsService = new ReportsService();
