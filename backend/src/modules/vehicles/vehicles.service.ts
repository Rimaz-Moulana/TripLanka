import { Prisma, VehicleCategory, VehicleStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';

export function hasDateOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export class VehiclesService {
  async list(query: Record<string, unknown>) {
    const category = typeof query.category === 'string' && query.category ? (query.category as VehicleCategory) : undefined;
    const status = typeof query.status === 'string' && query.status ? (query.status as VehicleStatus) : undefined;
    const search = typeof query.search === 'string' ? query.search.trim() : '';

    return prisma.vehicle.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { registrationNumber: { contains: search, mode: 'insensitive' } },
                { brand: { contains: search, mode: 'insensitive' } },
                { model: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        assignments: {
          where: { status: { in: ['ASSIGNED', 'ON_TRIP'] } },
          include: { booking: { select: { id: true, bookingReference: true, startDate: true, endDate: true, status: true } } },
        },
        _count: { select: { maintenance: true, documents: true, assignments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
        maintenance: { orderBy: { serviceDate: 'desc' } },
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
                traveler: { include: { user: { select: { firstName: true, lastName: true } } } },
              },
            },
          },
        },
        expenses: { orderBy: { expenseDate: 'desc' }, take: 20 },
      },
    });
    if (!vehicle) throw new NotFoundError('Vehicle not found');
    return vehicle;
  }

  async create(input: Record<string, unknown>, actorId: string) {
    const vehicle = await prisma.vehicle.create({
      data: {
        registrationNumber: String(input.registrationNumber),
        category: input.category as VehicleCategory,
        brand: String(input.brand),
        model: String(input.model),
        manufacturingYear: Number(input.manufacturingYear),
        passengerCapacity: Number(input.passengerCapacity),
        luggageCapacity: Number(input.luggageCapacity),
        fuelType: String(input.fuelType),
        currentMileageKm: Number(input.currentMileageKm ?? 0),
        insuranceProvider: (input.insuranceProvider as string) ?? null,
        insurancePolicyNo: (input.insurancePolicyNo as string) ?? null,
        insuranceExpiry: input.insuranceExpiry ? new Date(String(input.insuranceExpiry)) : null,
        revenueLicenseNo: (input.revenueLicenseNo as string) ?? null,
        revenueLicenseExpiry: input.revenueLicenseExpiry ? new Date(String(input.revenueLicenseExpiry)) : null,
        imageUrls: (input.imageUrls ?? []) as Prisma.InputJsonValue,
        status: (input.status as VehicleStatus) ?? 'AVAILABLE',
        notes: (input.notes as string) ?? null,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
      },
    });
    await writeAuditLog({ actorId, action: 'VEHICLE_CREATED', entityType: 'Vehicle', entityId: vehicle.id });
    return vehicle;
  }

  async update(id: string, input: Record<string, unknown>, actorId: string) {
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Vehicle not found');

    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(input.registrationNumber !== undefined ? { registrationNumber: String(input.registrationNumber) } : {}),
        ...(input.category !== undefined ? { category: input.category as VehicleCategory } : {}),
        ...(input.brand !== undefined ? { brand: String(input.brand) } : {}),
        ...(input.model !== undefined ? { model: String(input.model) } : {}),
        ...(input.manufacturingYear !== undefined ? { manufacturingYear: Number(input.manufacturingYear) } : {}),
        ...(input.passengerCapacity !== undefined ? { passengerCapacity: Number(input.passengerCapacity) } : {}),
        ...(input.luggageCapacity !== undefined ? { luggageCapacity: Number(input.luggageCapacity) } : {}),
        ...(input.fuelType !== undefined ? { fuelType: String(input.fuelType) } : {}),
        ...(input.currentMileageKm !== undefined ? { currentMileageKm: Number(input.currentMileageKm) } : {}),
        ...(input.insuranceExpiry !== undefined ? { insuranceExpiry: input.insuranceExpiry ? new Date(String(input.insuranceExpiry)) : null } : {}),
        ...(input.revenueLicenseExpiry !== undefined ? { revenueLicenseExpiry: input.revenueLicenseExpiry ? new Date(String(input.revenueLicenseExpiry)) : null } : {}),
        ...(input.status !== undefined ? { status: input.status as VehicleStatus } : {}),
        ...(input.notes !== undefined ? { notes: (input.notes as string) ?? null } : {}),
        ...(input.customFields !== undefined ? { customFields: input.customFields as Prisma.InputJsonValue } : {}),
      },
    });
    await writeAuditLog({ actorId, action: 'VEHICLE_UPDATED', entityType: 'Vehicle', entityId: id });
    return updated;
  }

  async addMaintenance(
    vehicleId: string,
    input: {
      serviceType: string;
      description: string;
      serviceDate: string;
      nextDueDate?: string | null;
      mileageAtService?: number;
      costLkr: number;
      vendor?: string;
      status: string;
    },
    actorId: string,
  ) {
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundError('Vehicle not found');

    const record = await prisma.$transaction(async (tx) => {
      const m = await tx.vehicleMaintenance.create({
        data: {
          vehicleId,
          serviceType: input.serviceType,
          description: input.description,
          serviceDate: new Date(input.serviceDate),
          nextDueDate: input.nextDueDate ? new Date(input.nextDueDate) : null,
          mileageAtService: input.mileageAtService ?? null,
          costLkr: input.costLkr,
          vendor: input.vendor ?? null,
          status: input.status,
        },
      });
      if (input.status === 'IN_PROGRESS') {
        await tx.vehicle.update({ where: { id: vehicleId }, data: { status: 'UNDER_MAINTENANCE' } });
      }
      if (input.costLkr > 0) {
        await tx.expense.create({
          data: {
            category: 'VEHICLE',
            vehicleId,
            recordedById: actorId,
            title: `${vehicle.registrationNumber} - ${input.serviceType}`,
            description: input.description,
            amount: input.costLkr,
            currencyCode: 'LKR',
            amountLkr: input.costLkr,
            expenseDate: new Date(input.serviceDate),
          },
        });
      }
      return m;
    });
    return record;
  }

  async getExpiringDocuments(daysAhead = 45) {
    const cutoff = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
    return prisma.vehicle.findMany({
      where: {
        OR: [
          { insuranceExpiry: { lte: cutoff } },
          { revenueLicenseExpiry: { lte: cutoff } },
        ],
      },
      select: {
        id: true,
        registrationNumber: true,
        brand: true,
        model: true,
        insuranceExpiry: true,
        revenueLicenseExpiry: true,
      },
    });
  }

  async getAvailableVehicles(startDateStr: string, endDateStr: string) {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ValidationError('Invalid startDate or endDate');
    }

    const vehicles = await prisma.vehicle.findMany({
      where: { isOperational: true, status: { notIn: ['UNDER_MAINTENANCE', 'INACTIVE'] } },
      include: {
        assignments: {
          where: {
            status: { in: ['ASSIGNED', 'ON_TRIP'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        },
      },
      orderBy: { category: 'asc' },
    });

    return vehicles.filter((v) => v.assignments.length === 0);
  }

  async assignToBooking(
    vehicleId: string,
    input: { bookingId: string; startDate?: string; endDate?: string; notes?: string },
    actorId: string,
  ) {
    return prisma.$transaction(
      async (tx) => {
        const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } });
        if (!vehicle) throw new NotFoundError('Vehicle not found');
        if (!vehicle.isOperational || vehicle.status === 'UNDER_MAINTENANCE' || vehicle.status === 'INACTIVE') {
          throw new ConflictError(`Vehicle ${vehicle.registrationNumber} is currently ${vehicle.status} and cannot be assigned.`);
        }

        const booking = await tx.booking.findUnique({ where: { id: input.bookingId } });
        if (!booking) throw new NotFoundError('Booking not found');
        if (booking.status === 'CANCELLED') {
          throw new ConflictError('Cannot assign a vehicle to a cancelled booking.');
        }

        const startDate = input.startDate ? new Date(input.startDate) : booking.startDate;
        const endDate = input.endDate ? new Date(input.endDate) : booking.endDate;
        if (endDate < startDate) {
          throw new ValidationError('End date must be on or after start date.');
        }

        const overlapping = await tx.vehicleAssignment.findFirst({
          where: {
            vehicleId,
            bookingId: { not: booking.id },
            status: { in: ['ASSIGNED', 'ON_TRIP'] },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
          include: { booking: { select: { bookingReference: true } } },
        });

        if (overlapping) {
          throw new ConflictError(
            `Double-booking prevented: Vehicle ${vehicle.registrationNumber} is already assigned to booking ${overlapping.booking.bookingReference} during these dates.`,
            { conflictingBookingId: overlapping.bookingId, bookingReference: overlapping.booking.bookingReference },
          );
        }

        await tx.vehicleAssignment.updateMany({
          where: { bookingId: booking.id, status: { in: ['ASSIGNED', 'ON_TRIP'] } },
          data: { status: 'CANCELLED' },
        });

        const assignment = await tx.vehicleAssignment.create({
          data: {
            vehicleId,
            bookingId: booking.id,
            startDate,
            endDate,
            status: 'ASSIGNED',
            notes: input.notes ?? null,
          },
          include: { vehicle: true, booking: { select: { id: true, bookingReference: true } } },
        });

        await tx.vehicle.update({
          where: { id: vehicleId },
          data: { status: 'ASSIGNED' },
        });

        await writeAuditLog(
          {
            actorId,
            action: 'VEHICLE_ASSIGNED',
            entityType: 'VehicleAssignment',
            entityId: assignment.id,
            details: { vehicleId, bookingId: booking.id, registrationNumber: vehicle.registrationNumber },
          },
          tx,
        );

        return assignment;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}

export const vehiclesService = new VehiclesService();
