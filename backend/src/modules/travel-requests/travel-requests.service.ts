import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../common/errors.js';
import { buildPaginationMeta, parsePagination } from '../../common/response.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';
import { notificationService } from '../notifications/notification.service.js';

export class TravelRequestsService {
  private async generateReference(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await prisma.travelRequest.count();
    return `TR-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async create(
    user: AuthUser,
    input: {
      tourPackageId?: string;
      arrivalDate: string;
      departureDate: string;
      arrivalAirport: string;
      arrivalFlightNumber?: string;
      adultsCount: number;
      childrenCount: number;
      preferredVehicleType?: string;
      accommodationPref?: string;
      budgetRange?: string;
      budgetCurrency: string;
      travelInterests: string[];
      destinationIds: string[];
      specialRequirements?: string;
      additionalNotes?: string;
      customFields: Record<string, unknown>;
      saveAsDraft: boolean;
    },
  ) {
    const arrival = new Date(input.arrivalDate);
    const departure = new Date(input.departureDate);
    if (Number.isNaN(arrival.getTime()) || Number.isNaN(departure.getTime()) || departure < arrival) {
      throw new ValidationError('Departure date must be on or after arrival date.');
    }

    const durationDays = Math.max(1, Math.ceil((departure.getTime() - arrival.getTime()) / (1000 * 60 * 60 * 24)) + 1);

    let traveler = await prisma.traveler.findUnique({ where: { userId: user.id } });
    if (!traveler) {
      traveler = await prisma.traveler.create({ data: { userId: user.id } });
    }

    const referenceNumber = await this.generateReference();
    const status = input.saveAsDraft ? 'DRAFT' : 'SUBMITTED';

    const created = await prisma.$transaction(async (tx) => {
      const tr = await tx.travelRequest.create({
        data: {
          referenceNumber,
          travelerId: traveler!.id,
          tourPackageId: input.tourPackageId ?? null,
          status,
          arrivalDate: arrival,
          departureDate: departure,
          arrivalAirport: input.arrivalAirport,
          arrivalFlightNumber: input.arrivalFlightNumber ?? null,
          adultsCount: input.adultsCount,
          childrenCount: input.childrenCount,
          travelersCount: input.adultsCount + input.childrenCount,
          preferredVehicleType: input.preferredVehicleType ?? null,
          accommodationPref: input.accommodationPref ?? null,
          budgetRange: input.budgetRange ?? null,
          budgetCurrency: input.budgetCurrency,
          travelDurationDays: durationDays,
          travelInterests: input.travelInterests as Prisma.InputJsonValue,
          specialRequirements: input.specialRequirements ?? null,
          additionalNotes: input.additionalNotes ?? null,
          customFields: input.customFields as Prisma.InputJsonValue,
        },
      });

      if (input.destinationIds.length > 0) {
        await tx.travelRequestDestination.createMany({
          data: input.destinationIds.map((destId, idx) => ({
            travelRequestId: tr.id,
            destinationId: destId,
            priorityOrder: idx + 1,
          })),
        });
      }

      await writeAuditLog(
        {
          actorId: user.id,
          action: 'TRAVEL_REQUEST_CREATED',
          entityType: 'TravelRequest',
          entityId: tr.id,
          details: { referenceNumber, status },
        },
        tx,
      );

      return tr;
    });

    if (status === 'SUBMITTED') {
      await notificationService.dispatch({
        userId: user.id,
        eventKey: 'TRAVEL_REQUEST_SUBMITTED',
        email: user.email,
        variables: { referenceNumber },
        linkUrl: `/portal/requests/${created.id}`,
      });
    }

    return this.getById(created.id, user);
  }

  async list(user: AuthUser, query: Record<string, unknown>) {
    const { page, limit, skip, search } = parsePagination(query);
    const status = typeof query.status === 'string' && query.status ? query.status : undefined;

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
    );

    const where: Prisma.TravelRequestWhereInput = {
      ...(status ? { status } : {}),
      ...(!isStaff ? { traveler: { userId: user.id } } : {}),
      ...(search
        ? {
            OR: [
              { referenceNumber: { contains: search, mode: 'insensitive' } },
              { traveler: { user: { firstName: { contains: search, mode: 'insensitive' } } } },
              { traveler: { user: { lastName: { contains: search, mode: 'insensitive' } } } },
              { traveler: { user: { email: { contains: search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.travelRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          traveler: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, country: true } } } },
          assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
          destinations: { include: { destination: { select: { id: true, name: true, slug: true } } } },
          tourPackage: { select: { id: true, title: true, slug: true } },
          _count: { select: { itineraries: true, quotations: true, bookings: true } },
        },
      }),
      prisma.travelRequest.count({ where }),
    ]);

    return { items, meta: buildPaginationMeta(page, limit, total) };
  }

  async getById(id: string, user: AuthUser) {
    const tr = await prisma.travelRequest.findUnique({
      where: { id },
      include: {
        traveler: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, country: true } } } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        tourPackage: true,
        destinations: { include: { destination: true }, orderBy: { priorityOrder: 'asc' } },
        comments: {
          include: { author: { select: { id: true, firstName: true, lastName: true, email: true } } },
          orderBy: { createdAt: 'asc' },
        },
        itineraries: { orderBy: { createdAt: 'desc' } },
        quotations: { include: { items: true }, orderBy: { createdAt: 'desc' } },
        bookings: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!tr) throw new NotFoundError('Travel request not found');

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
    );
    if (!isStaff && tr.traveler.userId !== user.id) {
      throw new ForbiddenError('You can only access your own travel requests.');
    }

    if (!isStaff) {
      tr.comments = tr.comments.filter((c) => !c.isInternal);
    }

    return tr;
  }

  async transitionStatus(id: string, toStatus: string, user: AuthUser, comment?: string) {
    const tr = await prisma.travelRequest.findUnique({
      where: { id },
      include: { traveler: { include: { user: true } } },
    });
    if (!tr) throw new NotFoundError('Travel request not found');

    const workflow = await prisma.workflowDefinition.findUnique({
      where: { key: 'travel_request' },
      include: { transitions: { where: { isActive: true } } },
    });

    const isSuperAdmin = user.roles.includes('SUPER_ADMIN');
    if (workflow && !isSuperAdmin) {
      const transition = workflow.transitions.find(
        (t) => t.fromStatus === tr.status && t.toStatus === toStatus,
      );
      if (!transition) {
        throw new ValidationError(`Invalid status transition from ${tr.status} to ${toStatus}.`);
      }
      const allowedRoles = Array.isArray(transition.allowedRoles) ? (transition.allowedRoles as string[]) : [];
      if (allowedRoles.length > 0 && !allowedRoles.some((r) => user.roles.includes(r))) {
        throw new ForbiddenError(`Your role cannot transition from ${tr.status} to ${toStatus}.`);
      }
      if (transition.requiresComment && !comment?.trim()) {
        throw new ValidationError('A comment is required for this status transition.');
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.travelRequest.update({
        where: { id },
        data: { status: toStatus },
      });

      await tx.travelRequestComment.create({
        data: {
          travelRequestId: id,
          authorId: user.id,
          body: comment ? `Status changed to ${toStatus}: ${comment}` : `Status updated from ${tr.status} to ${toStatus}`,
          isInternal: false,
        },
      });

      await writeAuditLog(
        {
          actorId: user.id,
          action: 'TRAVEL_REQUEST_STATUS_CHANGED',
          entityType: 'TravelRequest',
          entityId: id,
          details: { fromStatus: tr.status, toStatus, comment },
        },
        tx,
      );

      return res;
    });

    return updated;
  }

  async assignCoordinator(id: string, assignedToId: string, actor: AuthUser) {
    const [tr, assignee] = await Promise.all([
      prisma.travelRequest.findUnique({ where: { id } }),
      prisma.user.findUnique({ where: { id: assignedToId } }),
    ]);
    if (!tr) throw new NotFoundError('Travel request not found');
    if (!assignee) throw new NotFoundError('Assignee user not found');

    const updated = await prisma.travelRequest.update({
      where: { id },
      data: { assignedToId, status: tr.status === 'SUBMITTED' ? 'UNDER_REVIEW' : tr.status },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: 'TRAVEL_REQUEST_ASSIGNED',
      entityType: 'TravelRequest',
      entityId: id,
      details: { assignedToId },
    });

    await notificationService.dispatch({
      userId: assignee.id,
      eventKey: 'TRAVEL_REQUEST_ASSIGNED',
      email: assignee.email,
      variables: {
        referenceNumber: tr.referenceNumber,
        assigneeName: `${assignee.firstName} ${assignee.lastName}`,
      },
      linkUrl: `/admin/requests/${id}`,
    });

    return updated;
  }

  async addComment(id: string, user: AuthUser, body: string, isInternal: boolean) {
    const tr = await prisma.travelRequest.findUnique({
      where: { id },
      include: { traveler: true },
    });
    if (!tr) throw new NotFoundError('Travel request not found');

    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'CUSTOMER_SUPPORT'].includes(r),
    );
    if (!isStaff && tr.traveler.userId !== user.id) {
      throw new ForbiddenError('Access denied');
    }

    return prisma.travelRequestComment.create({
      data: {
        travelRequestId: id,
        authorId: user.id,
        body,
        isInternal: isStaff ? isInternal : false,
      },
      include: { author: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }
}

export const travelRequestsService = new TravelRequestsService();
