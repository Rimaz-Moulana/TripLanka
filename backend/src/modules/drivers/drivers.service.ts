import argon2 from 'argon2';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';

export class DriversService {
  async list(query: Record<string, unknown>) {
    const search = typeof query.search === 'string' ? query.search.trim() : '';
    const employmentStatus = typeof query.employmentStatus === 'string' && query.employmentStatus ? query.employmentStatus : undefined;

    return prisma.driver.findMany({
      where: {
        ...(employmentStatus ? { employmentStatus } : {}),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { licenseNumber: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        assignments: {
          where: { status: { in: ['ASSIGNED', 'ACCEPTED', 'ON_TRIP'] } },
          include: { booking: { select: { id: true, bookingReference: true, startDate: true, endDate: true, status: true } } },
        },
        _count: { select: { assignments: true, documents: true } },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  async getById(id: string) {
    const driver = await prisma.driver.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, status: true, lastLoginAt: true } },
        documents: { orderBy: { createdAt: 'desc' } },
        availability: { orderBy: { startDate: 'desc' }, take: 20 },
        assignments: {
          orderBy: { startDate: 'desc' },
          include: {
            booking: {
              select: {
                id: true,
                bookingReference: true,
                status: true,
                startDate: true,
                endDate: true,
                pickupLocation: true,
                traveler: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
              },
            },
          },
        },
        expenses: { orderBy: { expenseDate: 'desc' }, take: 20 },
      },
    });
    if (!driver) throw new NotFoundError('Driver not found');
    return driver;
  }

  async create(input: Record<string, unknown>, actorId: string) {
    return prisma.$transaction(async (tx) => {
      let userId = (input.userId as string | null | undefined) ?? null;

      if (!userId && input.createUserAccount && input.email) {
        const email = String(input.email).toLowerCase();
        const existingUser = await tx.user.findUnique({ where: { email } });
        if (existingUser) {
          throw new ConflictError('A user account with this email already exists.');
        }
        const driverRole = await tx.role.findUnique({ where: { code: 'DRIVER' } });
        const parts = String(input.fullName).trim().split(/\s+/);
        const firstName = parts[0] || 'Driver';
        const lastName = parts.slice(1).join(' ') || 'TripLanka';
        const passwordHash = await argon2.hash(String(input.password || 'TripLanka@2026!'));
        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
            firstName,
            lastName,
            phone: String(input.phone),
            country: 'Sri Lanka',
            status: 'ACTIVE',
            emailVerified: true,
            emailVerifiedAt: new Date(),
          },
        });
        if (driverRole) {
          await tx.userRole.create({ data: { userId: user.id, roleId: driverRole.id } });
        }
        userId = user.id;
      }

      const driver = await tx.driver.create({
        data: {
          userId,
          fullName: String(input.fullName),
          phone: String(input.phone),
          email: (input.email as string) ?? null,
          address: (input.address as string) ?? null,
          profileImageUrl: (input.profileImageUrl as string) ?? null,
          licenseNumber: String(input.licenseNumber),
          licenseExpiry: new Date(String(input.licenseExpiry)),
          languages: (input.languages ?? ['English', 'Sinhala']) as Prisma.InputJsonValue,
          experienceYears: Number(input.experienceYears ?? 1),
          emergencyContact: (input.emergencyContact as string) ?? null,
          employmentStatus: String(input.employmentStatus ?? 'ACTIVE'),
          isAvailable: input.isAvailable !== false,
          notes: (input.notes as string) ?? null,
          customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        },
      });

      await writeAuditLog({ actorId, action: 'DRIVER_CREATED', entityType: 'Driver', entityId: driver.id }, tx);
      return driver;
    });
  }

  async update(id: string, input: Record<string, unknown>, actorId: string) {
    const existing = await prisma.driver.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Driver not found');

    const updated = await prisma.driver.update({
      where: { id },
      data: {
        ...(input.fullName !== undefined ? { fullName: String(input.fullName) } : {}),
        ...(input.phone !== undefined ? { phone: String(input.phone) } : {}),
        ...(input.email !== undefined ? { email: (input.email as string) ?? null } : {}),
        ...(input.address !== undefined ? { address: (input.address as string) ?? null } : {}),
        ...(input.licenseNumber !== undefined ? { licenseNumber: String(input.licenseNumber) } : {}),
        ...(input.licenseExpiry !== undefined ? { licenseExpiry: new Date(String(input.licenseExpiry)) } : {}),
        ...(input.languages !== undefined ? { languages: input.languages as Prisma.InputJsonValue } : {}),
        ...(input.experienceYears !== undefined ? { experienceYears: Number(input.experienceYears) } : {}),
        ...(input.emergencyContact !== undefined ? { emergencyContact: (input.emergencyContact as string) ?? null } : {}),
        ...(input.employmentStatus !== undefined ? { employmentStatus: String(input.employmentStatus) } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: Boolean(input.isAvailable) } : {}),
        ...(input.notes !== undefined ? { notes: (input.notes as string) ?? null } : {}),
        ...(input.customFields !== undefined ? { customFields: input.customFields as Prisma.InputJsonValue } : {}),
      },
    });
    await writeAuditLog({ actorId, action: 'DRIVER_UPDATED', entityType: 'Driver', entityId: id });
    return updated;
  }

  async getExpiringLicenses(daysAhead = 45) {
    const cutoff = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
    return prisma.driver.findMany({
      where: { licenseExpiry: { lte: cutoff } },
      select: { id: true, fullName: true, phone: true, licenseNumber: true, licenseExpiry: true },
    });
  }

  async getAvailableDrivers(startDateStr: string, endDateStr: string) {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ValidationError('Invalid startDate or endDate');
    }

    const drivers = await prisma.driver.findMany({
      where: { employmentStatus: 'ACTIVE', isAvailable: true },
      include: {
        assignments: {
          where: {
            status: { in: ['ASSIGNED', 'ACCEPTED', 'ON_TRIP'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        },
        availability: {
          where: {
            status: { in: ['UNAVAILABLE', 'LEAVE'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    return drivers.filter((d) => d.assignments.length === 0 && d.availability.length === 0);
  }

  async addAvailability(driverId: string, input: { startDate: string; endDate: string; status: string; reason?: string }) {
    return prisma.driverAvailability.create({
      data: {
        driverId,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        status: input.status,
        reason: input.reason ?? null,
      },
    });
  }

  async assignToBooking(
    driverId: string,
    input: { bookingId: string; startDate?: string; endDate?: string; pickupLocation?: string },
    actorId: string,
  ) {
    const assignment = await prisma.$transaction(
      async (tx) => {
        const driver = await tx.driver.findUnique({ where: { id: driverId } });
        if (!driver) throw new NotFoundError('Driver not found');
        if (driver.employmentStatus !== 'ACTIVE' || !driver.isAvailable) {
          throw new ConflictError(`Driver ${driver.fullName} is currently unavailable (${driver.employmentStatus}).`);
        }

        const booking = await tx.booking.findUnique({ where: { id: input.bookingId } });
        if (!booking) throw new NotFoundError('Booking not found');
        if (booking.status === 'CANCELLED') {
          throw new ConflictError('Cannot assign a driver to a cancelled booking.');
        }

        const startDate = input.startDate ? new Date(input.startDate) : booking.startDate;
        const endDate = input.endDate ? new Date(input.endDate) : booking.endDate;
        if (endDate < startDate) {
          throw new ValidationError('End date must be on or after start date.');
        }

        const overlapping = await tx.driverAssignment.findFirst({
          where: {
            driverId,
            bookingId: { not: booking.id },
            status: { in: ['ASSIGNED', 'ACCEPTED', 'ON_TRIP'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
          include: { booking: { select: { bookingReference: true } } },
        });

        if (overlapping) {
          throw new ConflictError(
            `Double-booking prevented: Driver ${driver.fullName} is already assigned to booking ${overlapping.booking.bookingReference} during these dates.`,
            { conflictingBookingId: overlapping.bookingId, bookingReference: overlapping.booking.bookingReference },
          );
        }

        const leaveConflict = await tx.driverAvailability.findFirst({
          where: {
            driverId,
            status: { in: ['UNAVAILABLE', 'LEAVE'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        });
        if (leaveConflict) {
          throw new ConflictError(`Driver ${driver.fullName} is marked ${leaveConflict.status} for the selected dates.`);
        }

        await tx.driverAssignment.updateMany({
          where: { bookingId: booking.id, status: { in: ['ASSIGNED', 'ACCEPTED', 'ON_TRIP'] } },
          data: { status: 'CANCELLED' },
        });

        const created = await tx.driverAssignment.create({
          data: {
            driverId,
            bookingId: booking.id,
            startDate,
            endDate,
            status: 'ASSIGNED',
            pickupLocation: input.pickupLocation ?? booking.pickupLocation ?? null,
          },
          include: { driver: true, booking: { select: { id: true, bookingReference: true } } },
        });

        await writeAuditLog(
          {
            actorId,
            action: 'DRIVER_ASSIGNED',
            entityType: 'DriverAssignment',
            entityId: created.id,
            details: { driverId, bookingId: booking.id, driverName: driver.fullName },
          },
          tx,
        );

        return { created, driver, booking };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (assignment.driver.userId) {
      await notificationService.dispatch({
        userId: assignment.driver.userId,
        eventKey: 'DRIVER_ASSIGNED',
        email: assignment.driver.email ?? undefined,
        variables: {
          driverName: assignment.driver.fullName,
          bookingReference: assignment.booking.bookingReference,
        },
        linkUrl: '/driver',
      });
    }

    return assignment.created;
  }

  // --- Driver Portal ---
  async getMyDriverPortal(user: AuthUser) {
    const driver = await prisma.driver.findUnique({
      where: { userId: user.id },
      include: {
        assignments: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { startDate: 'asc' },
          include: {
            booking: {
              include: {
                traveler: {
                  include: {
                    user: { select: { firstName: true, lastName: true, phone: true, country: true } },
                  },
                },
                itinerary: {
                  include: {
                    days: {
                      orderBy: { dayNumber: 'asc' },
                      include: {
                        destination: { select: { name: true } },
                        activities: { orderBy: { sortOrder: 'asc' } },
                      },
                    },
                  },
                },
                vehicleAssignments: {
                  where: { status: { not: 'CANCELLED' } },
                  include: { vehicle: true },
                },
              },
            },
          },
        },
      },
    });

    if (!driver) throw new NotFoundError('Driver profile is not linked to your account.');
    return driver;
  }

  async updateMyAssignmentStatus(
    user: AuthUser,
    assignmentId: string,
    input: { status: 'ACCEPTED' | 'ON_TRIP' | 'COMPLETED'; driverNotes?: string },
  ) {
    const driver = await prisma.driver.findUnique({ where: { userId: user.id } });
    if (!driver) throw new ForbiddenError('Driver profile not found.');

    const assignment = await prisma.driverAssignment.findUnique({
      where: { id: assignmentId },
      include: { booking: true },
    });
    if (!assignment || assignment.driverId !== driver.id) {
      throw new ForbiddenError('You can only update your own assigned trips.');
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.driverAssignment.update({
        where: { id: assignmentId },
        data: {
          status: input.status,
          driverNotes: input.driverNotes ?? assignment.driverNotes,
          ...(input.status === 'COMPLETED' ? { completedAt: new Date() } : {}),
        },
      });

      if (input.status === 'ON_TRIP') {
        await tx.booking.update({ where: { id: assignment.bookingId }, data: { status: 'IN_PROGRESS' } });
        await tx.vehicleAssignment.updateMany({
          where: { bookingId: assignment.bookingId, status: 'ASSIGNED' },
          data: { status: 'ON_TRIP' },
        });
      }

      if (input.status === 'COMPLETED') {
        await tx.vehicleAssignment.updateMany({
          where: { bookingId: assignment.bookingId, status: { in: ['ASSIGNED', 'ON_TRIP'] } },
          data: { status: 'COMPLETED' },
        });
      }

      await writeAuditLog(
        {
          actorId: user.id,
          action: 'DRIVER_TRIP_STATUS_UPDATED',
          entityType: 'DriverAssignment',
          entityId: assignmentId,
          details: { status: input.status, bookingId: assignment.bookingId },
        },
        tx,
      );

      return updated;
    });
  }
}

export const driversService = new DriversService();
