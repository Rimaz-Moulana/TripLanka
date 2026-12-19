import { prisma } from '../../config/prisma.js';
import { generateRandomToken } from '../../common/crypto.js';
import { NotFoundError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';
import { AuthUser } from '../../middleware/auth.js';

export class ItinerariesService {
  async list(user: AuthUser, templatesOnly = false) {
    const isStaff = user.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'TOUR_GUIDE', 'CUSTOMER_SUPPORT'].includes(r),
    );

    return prisma.itinerary.findMany({
      where: {
        ...(templatesOnly ? { isTemplate: true } : {}),
        ...(!isStaff ? { travelRequest: { traveler: { userId: user.id } } } : {}),
      },
      include: {
        travelRequest: { select: { id: true, referenceNumber: true } },
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            destination: { select: { id: true, name: true, slug: true } },
            activities: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    const it = await prisma.itinerary.findUnique({
      where: { id },
      include: {
        travelRequest: {
          include: {
            traveler: { include: { user: { select: { firstName: true, lastName: true, email: true, country: true } } } },
          },
        },
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            destination: true,
            activities: { orderBy: { sortOrder: 'asc' }, include: { attraction: true } },
          },
        },
      },
    });
    if (!it) throw new NotFoundError('Itinerary not found');
    return it;
  }

  async getByShareToken(shareToken: string) {
    const it = await prisma.itinerary.findUnique({
      where: { shareToken },
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            destination: { select: { id: true, name: true, slug: true, imageUrl: true } },
            activities: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });
    if (!it) throw new NotFoundError('Shared itinerary not found');
    return it;
  }

  async create(
    input: {
      travelRequestId?: string | null;
      title: string;
      isTemplate: boolean;
      startDate?: string | null;
      endDate?: string | null;
      totalDays: number;
      estimatedDistanceKm?: number | null;
      notes?: string | null;
      tourGuideName?: string | null;
      status: string;
      days: Array<{
        dayNumber: number;
        date?: string | null;
        title: string;
        destinationId?: string | null;
        accommodationName?: string | null;
        accommodationDetails?: string | null;
        restaurantSuggestions?: string | null;
        transportNotes?: string | null;
        estimatedDriveHours?: number | null;
        estimatedDistanceKm?: number | null;
        notes?: string | null;
        activities: Array<{
          attractionId?: string | null;
          title: string;
          description?: string | null;
          startTime?: string | null;
          durationMinutes?: number | null;
          location?: string | null;
          sortOrder: number;
        }>;
      }>;
    },
    actorId: string,
  ) {
    const shareToken = generateRandomToken(10);

    const created = await prisma.$transaction(async (tx) => {
      const it = await tx.itinerary.create({
        data: {
          travelRequestId: input.travelRequestId ?? null,
          createdById: actorId,
          title: input.title,
          isTemplate: input.isTemplate,
          shareToken,
          startDate: input.startDate ? new Date(input.startDate) : null,
          endDate: input.endDate ? new Date(input.endDate) : null,
          totalDays: input.totalDays,
          estimatedDistanceKm: input.estimatedDistanceKm ?? null,
          notes: input.notes ?? null,
          tourGuideName: input.tourGuideName ?? null,
          status: input.status,
          days: {
            create: input.days.map((d) => ({
              dayNumber: d.dayNumber,
              date: d.date ? new Date(d.date) : null,
              title: d.title,
              destinationId: d.destinationId ?? null,
              accommodationName: d.accommodationName ?? null,
              accommodationDetails: d.accommodationDetails ?? null,
              restaurantSuggestions: d.restaurantSuggestions ?? null,
              transportNotes: d.transportNotes ?? null,
              estimatedDriveHours: d.estimatedDriveHours ?? null,
              estimatedDistanceKm: d.estimatedDistanceKm ?? null,
              notes: d.notes ?? null,
              activities: {
                create: d.activities.map((a, idx) => ({
                  attractionId: a.attractionId ?? null,
                  title: a.title,
                  description: a.description ?? null,
                  startTime: a.startTime ?? null,
                  durationMinutes: a.durationMinutes ?? null,
                  location: a.location ?? null,
                  sortOrder: a.sortOrder ?? idx,
                })),
              },
            })),
          },
        },
      });

      if (input.travelRequestId) {
        await tx.travelRequest.updateMany({
          where: { id: input.travelRequestId, status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
          data: { status: 'PLANNING' },
        });
      }

      await writeAuditLog(
        { actorId, action: 'ITINERARY_CREATED', entityType: 'Itinerary', entityId: it.id },
        tx,
      );

      return it;
    });

    return this.getById(created.id);
  }

  async update(
    id: string,
    input: Parameters<ItinerariesService['create']>[0],
    actorId: string,
  ) {
    const existing = await prisma.itinerary.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Itinerary not found');

    await prisma.$transaction(async (tx) => {
      await tx.itineraryDay.deleteMany({ where: { itineraryId: id } });
      await tx.itinerary.update({
        where: { id },
        data: {
          travelRequestId: input.travelRequestId ?? existing.travelRequestId,
          title: input.title,
          isTemplate: input.isTemplate,
          startDate: input.startDate ? new Date(input.startDate) : null,
          endDate: input.endDate ? new Date(input.endDate) : null,
          totalDays: input.totalDays,
          estimatedDistanceKm: input.estimatedDistanceKm ?? null,
          notes: input.notes ?? null,
          tourGuideName: input.tourGuideName ?? null,
          status: input.status,
          days: {
            create: input.days.map((d) => ({
              dayNumber: d.dayNumber,
              date: d.date ? new Date(d.date) : null,
              title: d.title,
              destinationId: d.destinationId ?? null,
              accommodationName: d.accommodationName ?? null,
              accommodationDetails: d.accommodationDetails ?? null,
              restaurantSuggestions: d.restaurantSuggestions ?? null,
              transportNotes: d.transportNotes ?? null,
              estimatedDriveHours: d.estimatedDriveHours ?? null,
              estimatedDistanceKm: d.estimatedDistanceKm ?? null,
              notes: d.notes ?? null,
              activities: {
                create: d.activities.map((a, idx) => ({
                  attractionId: a.attractionId ?? null,
                  title: a.title,
                  description: a.description ?? null,
                  startTime: a.startTime ?? null,
                  durationMinutes: a.durationMinutes ?? null,
                  location: a.location ?? null,
                  sortOrder: a.sortOrder ?? idx,
                })),
              },
            })),
          },
        },
      });
      await writeAuditLog(
        { actorId, action: 'ITINERARY_UPDATED', entityType: 'Itinerary', entityId: id },
        tx,
      );
    });

    return this.getById(id);
  }

  async duplicate(id: string, actorId: string, targetTravelRequestId?: string) {
    const src = await this.getById(id);
    return this.create(
      {
        travelRequestId: targetTravelRequestId ?? null,
        title: `${src.title} (Copy)`,
        isTemplate: false,
        startDate: src.startDate ? src.startDate.toISOString() : null,
        endDate: src.endDate ? src.endDate.toISOString() : null,
        totalDays: src.totalDays,
        estimatedDistanceKm: src.estimatedDistanceKm,
        notes: src.notes,
        tourGuideName: src.tourGuideName,
        status: 'DRAFT',
        days: src.days.map((d) => ({
          dayNumber: d.dayNumber,
          date: d.date ? d.date.toISOString() : null,
          title: d.title,
          destinationId: d.destinationId,
          accommodationName: d.accommodationName,
          accommodationDetails: d.accommodationDetails,
          restaurantSuggestions: d.restaurantSuggestions,
          transportNotes: d.transportNotes,
          estimatedDriveHours: d.estimatedDriveHours ? Number(d.estimatedDriveHours) : null,
          estimatedDistanceKm: d.estimatedDistanceKm,
          notes: d.notes,
          activities: d.activities.map((a) => ({
            attractionId: a.attractionId,
            title: a.title,
            description: a.description,
            startTime: a.startTime,
            durationMinutes: a.durationMinutes,
            location: a.location,
            sortOrder: a.sortOrder,
          })),
        })),
      },
      actorId,
    );
  }
}

export const itinerariesService = new ItinerariesService();
