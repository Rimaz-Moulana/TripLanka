import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { emailProvider, smsProvider, whatsAppProvider } from './notification.provider.js';

function interpolate(template: string, vars: Record<string, string | number | undefined>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined && val !== null ? String(val) : '';
  });
}

export class NotificationService {
  async dispatch(params: {
    userId: string;
    eventKey: string;
    variables?: Record<string, string | number | undefined>;
    linkUrl?: string;
    email?: string;
    phone?: string;
  }) {
    const tpl = await prisma.notificationTemplate.findUnique({
      where: { eventKey: params.eventKey },
    });

    const vars = params.variables ?? {};
    const title = tpl ? interpolate(tpl.titleTpl, vars) : params.eventKey;
    const body = tpl ? interpolate(tpl.bodyTpl, vars) : JSON.stringify(vars);

    const channels = Array.isArray(tpl?.channels) ? (tpl.channels as string[]) : ['IN_APP'];

    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        eventKey: params.eventKey,
        channel: 'IN_APP',
        title,
        body,
        linkUrl: params.linkUrl ?? null,
        metadata: vars as Prisma.InputJsonValue,
      },
    });

    if (tpl?.isActive !== false && channels.includes('EMAIL') && params.email) {
      const subject = tpl?.emailSubj ? interpolate(tpl.emailSubj, vars) : title;
      const html = tpl?.emailHtml ? interpolate(tpl.emailHtml, vars) : `<p>${body}</p>`;
      await emailProvider.sendEmail({ to: params.email, subject, html, text: body });
    }

    if (tpl?.isActive !== false && channels.includes('SMS') && params.phone) {
      await smsProvider.sendSms(params.phone, body);
    }

    if (tpl?.isActive !== false && channels.includes('WHATSAPP') && params.phone) {
      await whatsAppProvider.sendWhatsApp(params.phone, body);
    }

    return notification;
  }

  async listForUser(userId: string, unreadOnly = false) {
    return prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(userId: string, id: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async listTemplates() {
    return prisma.notificationTemplate.findMany({ orderBy: { eventKey: 'asc' } });
  }

  async updateTemplate(id: string, data: { titleTpl?: string; bodyTpl?: string; emailSubj?: string; emailHtml?: string; channels?: string[]; isActive?: boolean }) {
    return prisma.notificationTemplate.update({
      where: { id },
      data: {
        ...(data.titleTpl !== undefined ? { titleTpl: data.titleTpl } : {}),
        ...(data.bodyTpl !== undefined ? { bodyTpl: data.bodyTpl } : {}),
        ...(data.emailSubj !== undefined ? { emailSubj: data.emailSubj } : {}),
        ...(data.emailHtml !== undefined ? { emailHtml: data.emailHtml } : {}),
        ...(data.channels !== undefined ? { channels: data.channels as Prisma.InputJsonValue } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  }
}

export const notificationService = new NotificationService();
