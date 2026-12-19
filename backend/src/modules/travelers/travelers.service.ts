import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../common/errors.js';
import { encryptSensitiveText, maskSensitiveText } from '../../common/crypto.js';
import { buildPaginationMeta, parsePagination } from '../../common/response.js';

export class TravelersService {
  private sanitizeTraveler<T extends { passportNumber: string | null }>(t: T) {
    return {
      ...t,
      passportNumberMasked: maskSensitiveText(t.passportNumber),
      passportNumber: undefined,
    };
  }

  async getMyProfile(userId: string) {
    let traveler = await prisma.traveler.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, country: true, avatarUrl: true } },
      },
    });
    if (!traveler) {
      traveler = await prisma.traveler.create({
        data: { userId },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, country: true, avatarUrl: true } },
        },
      });
    }
    return this.sanitizeTraveler(traveler);
  }

  async updateMyProfile(
    userId: string,
    input: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      country?: string;
      avatarUrl?: string;
      nationality?: string;
      passportNumber?: string;
      passportExpiry?: string | null;
      preferredLanguage?: string;
      emergencyContact?: string;
      travelPreferences?: Record<string, unknown>;
      savedDestinationIds?: string[];
      customFields?: Record<string, unknown>;
    },
  ) {
    const existing = await prisma.traveler.findUnique({ where: { userId } });
    if (!existing) throw new NotFoundError('Traveler profile not found');

    await prisma.$transaction(async (tx) => {
      if (input.firstName || input.lastName || input.phone !== undefined || input.country !== undefined || input.avatarUrl !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(input.firstName ? { firstName: input.firstName } : {}),
            ...(input.lastName ? { lastName: input.lastName } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.country !== undefined ? { country: input.country } : {}),
            ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
          },
        });
      }

      await tx.traveler.update({
        where: { userId },
        data: {
          ...(input.nationality !== undefined ? { nationality: input.nationality } : {}),
          ...(input.passportNumber ? { passportNumber: encryptSensitiveText(input.passportNumber) } : {}),
          ...(input.passportExpiry !== undefined ? { passportExpiry: input.passportExpiry ? new Date(input.passportExpiry) : null } : {}),
          ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
          ...(input.emergencyContact !== undefined ? { emergencyContact: input.emergencyContact } : {}),
          ...(input.travelPreferences !== undefined ? { travelPreferences: input.travelPreferences as Prisma.InputJsonValue } : {}),
          ...(input.savedDestinationIds !== undefined ? { savedDestinationIds: input.savedDestinationIds as Prisma.InputJsonValue } : {}),
          ...(input.customFields !== undefined ? { customFields: input.customFields as Prisma.InputJsonValue } : {}),
        },
      });
    });

    return this.getMyProfile(userId);
  }

  async toggleSavedDestination(userId: string, destinationId: string) {
    const traveler = await prisma.traveler.findUnique({ where: { userId } });
    if (!traveler) throw new NotFoundError('Traveler profile not found');

    const current = Array.isArray(traveler.savedDestinationIds) ? (traveler.savedDestinationIds as string[]) : [];
    const exists = current.includes(destinationId);
    const next = exists ? current.filter((id) => id !== destinationId) : [...current, destinationId];

    await prisma.traveler.update({
      where: { userId },
      data: { savedDestinationIds: next as Prisma.InputJsonValue },
    });

    return { savedDestinationIds: next, saved: !exists };
  }

  async list(query: Record<string, unknown>) {
    const { page, limit, skip, search } = parsePagination(query);
    const where: Prisma.TravelerWhereInput = search
      ? {
          user: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { country: { contains: search, mode: 'insensitive' } },
            ],
          },
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.traveler.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, country: true, status: true } },
          _count: { select: { travelRequests: true, bookings: true } },
        },
      }),
      prisma.traveler.count({ where }),
    ]);

    return {
      items: items.map((t) => this.sanitizeTraveler(t)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getById(id: string) {
    const traveler = await prisma.traveler.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, country: true, status: true } },
        travelRequests: { orderBy: { createdAt: 'desc' }, take: 10 },
        bookings: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!traveler) throw new NotFoundError('Traveler not found');
    return this.sanitizeTraveler(traveler);
  }
}

export const travelersService = new TravelersService();
