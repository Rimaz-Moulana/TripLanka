import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../common/errors.js';

export class DestinationsService {
  async listDestinations(includeInactive = false) {
    return prisma.destination.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: { attractions: { where: includeInactive ? {} : { isActive: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async getDestinationBySlug(slug: string) {
    const dest = await prisma.destination.findUnique({
      where: { slug },
      include: { attractions: { where: { isActive: true } } },
    });
    if (!dest) throw new NotFoundError('Destination not found');
    return dest;
  }

  async upsertDestination(data: {
    id?: string;
    slug: string;
    name: string;
    province?: string;
    region?: string;
    summary: string;
    description: string;
    imageUrl: string;
    highlights?: string[];
    bestSeason?: string;
    isFeatured?: boolean;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    if (data.id) {
      return prisma.destination.update({
        where: { id: data.id },
        data: {
          slug: data.slug,
          name: data.name,
          province: data.province ?? null,
          region: data.region ?? null,
          summary: data.summary,
          description: data.description,
          imageUrl: data.imageUrl,
          highlights: (data.highlights ?? []) as Prisma.InputJsonValue,
          bestSeason: data.bestSeason ?? null,
          isFeatured: data.isFeatured ?? false,
          isActive: data.isActive ?? true,
          sortOrder: data.sortOrder ?? 0,
        },
      });
    }
    return prisma.destination.upsert({
      where: { slug: data.slug },
      update: {
        name: data.name,
        province: data.province ?? null,
        region: data.region ?? null,
        summary: data.summary,
        description: data.description,
        imageUrl: data.imageUrl,
        highlights: (data.highlights ?? []) as Prisma.InputJsonValue,
        bestSeason: data.bestSeason ?? null,
        isFeatured: data.isFeatured ?? false,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
      create: {
        slug: data.slug,
        name: data.name,
        province: data.province ?? null,
        region: data.region ?? null,
        summary: data.summary,
        description: data.description,
        imageUrl: data.imageUrl,
        highlights: (data.highlights ?? []) as Prisma.InputJsonValue,
        bestSeason: data.bestSeason ?? null,
        isFeatured: data.isFeatured ?? false,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async createAttraction(destinationId: string, data: { name: string; category: string; description: string; imageUrl?: string; estimatedHours?: number; entryFeeLkr?: number }) {
    return prisma.attraction.create({
      data: {
        destinationId,
        name: data.name,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl ?? null,
        estimatedHours: data.estimatedHours ?? null,
        entryFeeLkr: data.entryFeeLkr ?? null,
      },
    });
  }

  async listTourPackages(includeUnpublished = false, category?: string) {
    return prisma.tourPackage.findMany({
      where: {
        ...(includeUnpublished ? {} : { isPublished: true }),
        ...(category && category !== 'All' ? { category } : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async getTourPackageBySlug(slug: string) {
    const pkg = await prisma.tourPackage.findUnique({ where: { slug } });
    if (!pkg) throw new NotFoundError('Tour package not found');
    return pkg;
  }

  async upsertTourPackage(data: {
    id?: string;
    slug: string;
    title: string;
    category: string;
    durationDays: number;
    durationLabel: string;
    basePriceUsd: number;
    basePriceLkr: number;
    imageUrl: string;
    summary: string;
    description: string;
    highlights?: string[];
    inclusions?: string[];
    exclusions?: string[];
    sampleItinerary?: unknown[];
    isFeatured?: boolean;
    isPublished?: boolean;
    sortOrder?: number;
  }) {
    const payload = {
      slug: data.slug,
      title: data.title,
      category: data.category,
      durationDays: data.durationDays,
      durationLabel: data.durationLabel,
      basePriceUsd: data.basePriceUsd,
      basePriceLkr: data.basePriceLkr,
      imageUrl: data.imageUrl,
      summary: data.summary,
      description: data.description,
      highlights: (data.highlights ?? []) as Prisma.InputJsonValue,
      inclusions: (data.inclusions ?? []) as Prisma.InputJsonValue,
      exclusions: (data.exclusions ?? []) as Prisma.InputJsonValue,
      sampleItinerary: (data.sampleItinerary ?? []) as Prisma.InputJsonValue,
      isFeatured: data.isFeatured ?? false,
      isPublished: data.isPublished ?? true,
      sortOrder: data.sortOrder ?? 0,
    };
    if (data.id) {
      return prisma.tourPackage.update({ where: { id: data.id }, data: payload });
    }
    return prisma.tourPackage.upsert({
      where: { slug: data.slug },
      update: payload,
      create: payload,
    });
  }
}

export const destinationsService = new DestinationsService();
