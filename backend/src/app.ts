import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { openApiSpec } from './config/openapi.js';
import { errorHandler } from './middleware/errorHandler.js';
import { prisma } from './config/prisma.js';

import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';
import metadataRoutes from './modules/metadata/metadata.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import cmsRoutes from './modules/cms/cms.routes.js';
import travelersRoutes from './modules/travelers/travelers.routes.js';
import travelRequestsRoutes from './modules/travel-requests/travel-requests.routes.js';
import itinerariesRoutes from './modules/itineraries/itineraries.routes.js';
import destinationsRoutes from './modules/destinations/destinations.routes.js';
import vehiclesRoutes from './modules/vehicles/vehicles.routes.js';
import driversRoutes from './modules/drivers/drivers.routes.js';
import quotationsRoutes from './modules/quotations/quotations.routes.js';
import bookingsRoutes from './modules/bookings/bookings.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import expensesRoutes from './modules/expenses/expenses.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import uploadsRoutes from './modules/uploads/uploads.routes.js';
import domainsRoutes from './modules/domains/domains.routes.js';
import { domainsService } from './modules/domains/domains.service.js';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: async (origin, callback) => {
        if (!origin || env.corsOriginsList.includes(origin)) {
          return callback(null, true);
        }
        const allowedCustom = await domainsService.isAllowedCorsOrigin(origin);
        if (allowedCustom) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Static uploaded media
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR)));

  // Healthcheck
  app.get('/api/v1/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, status: 'healthy', database: 'connected', timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ success: false, status: 'degraded', database: 'disconnected' });
    }
  });

  // Swagger / OpenAPI
  app.get('/api/v1/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Versioned API Modules
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/roles', rolesRoutes);
  app.use('/api/v1/metadata', metadataRoutes);
  app.use('/api/v1/settings', settingsRoutes);
  app.use('/api/v1/cms', cmsRoutes);
  app.use('/api/v1/travelers', travelersRoutes);
  app.use('/api/v1/travel-requests', travelRequestsRoutes);
  app.use('/api/v1/itineraries', itinerariesRoutes);
  app.use('/api/v1/destinations', destinationsRoutes);
  app.use('/api/v1/vehicles', vehiclesRoutes);
  app.use('/api/v1/drivers', driversRoutes);
  app.use('/api/v1/quotations', quotationsRoutes);
  app.use('/api/v1/bookings', bookingsRoutes);
  app.use('/api/v1/payments', paymentsRoutes);
  app.use('/api/v1/expenses', expensesRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/uploads', uploadsRoutes);
  app.use('/api/v1/domains', domainsRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'API route not found' } });
  });

  app.use(errorHandler);
  return app;
}
