import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface IEmailProvider {
  sendEmail(message: EmailMessage): Promise<{ delivered: boolean; provider: string; error?: string }>;
}

export interface ISmsProvider {
  sendSms(phone: string, body: string): Promise<{ delivered: boolean; provider: string; reason?: string }>;
}

export interface IWhatsAppProvider {
  sendWhatsApp(phone: string, body: string): Promise<{ delivered: boolean; provider: string; reason?: string }>;
}

class SmtpEmailProvider implements IEmailProvider {
  async sendEmail(message: EmailMessage) {
    if (!env.SMTP_HOST || !env.SMTP_USER) {
      logger.info({ to: message.to, subject: message.subject }, '[EmailProvider:LogOnly] SMTP not configured; email logged');
      return { delivered: true, provider: 'log-only' };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: env.SMTP_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
      return { delivered: true, provider: 'smtp' };
    } catch (err) {
      logger.error({ err, to: message.to }, 'Failed to send SMTP email');
      return { delivered: false, provider: 'smtp', error: (err as Error).message };
    }
  }
}

class StubSmsProvider implements ISmsProvider {
  async sendSms(phone: string, body: string) {
    logger.info({ phone, preview: body.slice(0, 60) }, '[SmsProvider:Interface] SMS provider not configured');
    return { delivered: false, provider: 'unconfigured', reason: 'Configure SMS gateway credentials to enable SMS delivery' };
  }
}

class StubWhatsAppProvider implements IWhatsAppProvider {
  async sendWhatsApp(phone: string, body: string) {
    logger.info({ phone, preview: body.slice(0, 60) }, '[WhatsAppProvider:Interface] WhatsApp Business API not configured');
    return { delivered: false, provider: 'unconfigured', reason: 'Configure WhatsApp Business Cloud API credentials to enable automated delivery' };
  }
}

export const emailProvider: IEmailProvider = new SmtpEmailProvider();
export const smsProvider: ISmsProvider = new StubSmsProvider();
export const whatsAppProvider: IWhatsAppProvider = new StubWhatsAppProvider();
