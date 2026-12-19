import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';

export class CmsService {
  async getPublicBundle() {
    const [pages, destinations, packages, testimonials, faqs, settings, menus] = await Promise.all([
      prisma.websitePage.findMany({
        where: { status: 'PUBLISHED' },
        include: { sections: { where: { status: 'PUBLISHED', isVisible: true }, orderBy: { sortOrder: 'asc' } } },
      }),
      prisma.destination.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      prisma.tourPackage.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: 'asc' }] }),
      prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' } }),
      prisma.faq.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' } }),
      prisma.systemSetting.findMany({ where: { status: 'PUBLISHED', key: { in: ['general', 'branding', 'theme', 'maintenance'] } } }),
      prisma.menuDefinition.findMany({ where: { menuGroup: 'public_header', isVisible: true, status: 'PUBLISHED' }, orderBy: { sortOrder: 'asc' } }),
    ]);

    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) settingsMap[s.key] = s.value;

    const pagesMap: Record<string, unknown> = {};
    for (const p of pages) {
      pagesMap[p.slug] = {
        slug: p.slug,
        title: p.title,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        seoKeywords: p.seoKeywords,
        content: p.publishedContent,
        sections: p.sections.map((sec) => ({
          sectionKey: sec.sectionKey,
          sectionType: sec.sectionType,
          title: sec.title,
          subtitle: sec.subtitle,
          payload: sec.publishedPayload,
        })),
      };
    }

    return {
      pages: pagesMap,
      destinations,
      packages,
      testimonials,
      faqs,
      settings: settingsMap,
      headerMenu: menus,
    };
  }

  async getPublicPage(slug: string, preview = false) {
    const page = await prisma.websitePage.findUnique({
      where: { slug },
      include: { sections: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!page) throw new NotFoundError('Page not found');
    return {
      ...page,
      content: preview ? page.draftContent : page.publishedContent,
    };
  }

  async listPages() {
    return prisma.websitePage.findMany({
      include: { sections: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { slug: 'asc' },
    });
  }

  async savePageDraft(
    slug: string,
    input: {
      title?: string;
      seoTitle?: string;
      seoDescription?: string;
      seoKeywords?: string;
      draftContent: Record<string, unknown>;
    },
    actorId: string,
    publishImmediately = false,
  ) {
    const existing = await prisma.websitePage.findUnique({ where: { slug } });
    const nextVersion = (existing?.version ?? 0) + 1;

    const saved = await prisma.websitePage.upsert({
      where: { slug },
      update: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
        ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
        ...(input.seoKeywords !== undefined ? { seoKeywords: input.seoKeywords } : {}),
        draftContent: input.draftContent as Prisma.InputJsonValue,
        ...(publishImmediately
          ? { publishedContent: input.draftContent as Prisma.InputJsonValue, status: 'PUBLISHED', publishedAt: new Date() }
          : {}),
        version: nextVersion,
      },
      create: {
        slug,
        title: input.title || slug,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        seoKeywords: input.seoKeywords ?? null,
        draftContent: input.draftContent as Prisma.InputJsonValue,
        publishedContent: (publishImmediately ? input.draftContent : {}) as Prisma.InputJsonValue,
        status: publishImmediately ? 'PUBLISHED' : 'DRAFT',
        publishedAt: publishImmediately ? new Date() : null,
        version: 1,
      },
    });

    await writeAuditLog(
      {
        actorId,
        action: publishImmediately ? 'CMS_PAGE_PUBLISHED' : 'CMS_PAGE_DRAFT_SAVED',
        entityType: 'WebsitePage',
        entityId: saved.id,
        details: { slug, version: saved.version },
      },
    );

    return saved;
  }

  async publishPage(slug: string, actorId: string) {
    const page = await prisma.websitePage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundError('Page not found');

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.websitePage.update({
        where: { slug },
        data: {
          publishedContent: page.draftContent as Prisma.InputJsonValue,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          version: page.version + 1,
        },
      });
      await tx.websiteSection.updateMany({
        where: { pageId: page.id },
        data: { status: 'PUBLISHED' },
      });
      await writeAuditLog(
        { actorId, action: 'CMS_PAGE_PUBLISHED', entityType: 'WebsitePage', entityId: page.id, details: { slug } },
        tx,
      );
      return p;
    });

    return updated;
  }

  async listTestimonials(includeUnpublished = false) {
    return prisma.testimonial.findMany({
      where: includeUnpublished ? {} : { isPublished: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async upsertTestimonial(data: { id?: string; authorName: string; country: string; rating: number; quote: string; avatarUrl?: string; tripTitle?: string; isPublished?: boolean; sortOrder?: number }) {
    if (data.id) {
      return prisma.testimonial.update({ where: { id: data.id }, data });
    }
    return prisma.testimonial.create({ data });
  }

  async deleteTestimonial(id: string) {
    return prisma.testimonial.delete({ where: { id } });
  }

  async listFaqs(includeUnpublished = false) {
    return prisma.faq.findMany({
      where: includeUnpublished ? {} : { isPublished: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async upsertFaq(data: { id?: string; category: string; question: string; answer: string; isPublished?: boolean; sortOrder?: number }) {
    if (data.id) {
      return prisma.faq.update({ where: { id: data.id }, data });
    }
    return prisma.faq.create({ data });
  }

  async deleteFaq(id: string) {
    return prisma.faq.delete({ where: { id } });
  }

  async listMedia(category?: string) {
    return prisma.websiteMedia.findMany({
      where: { isActive: true, ...(category ? { category } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createMedia(data: { title: string; altText?: string; category: string; url: string; mimeType?: string; sizeBytes?: number }) {
    return prisma.websiteMedia.create({ data });
  }

  async submitContactInquiry(data: { name: string; email: string; phone?: string; subject?: string; message: string; source?: string; userId?: string }) {
    return prisma.contactInquiry.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        subject: data.subject ?? null,
        message: data.message,
        source: data.source ?? 'website',
        userId: data.userId ?? null,
      },
    });
  }

  async listContactInquiries() {
    return prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateInquiryStatus(id: string, status: string) {
    return prisma.contactInquiry.update({ where: { id }, data: { status } });
  }
}

export const cmsService = new CmsService();
