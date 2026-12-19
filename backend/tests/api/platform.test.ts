import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
(process.env as Record<string, string>).NODE_ENV = 'test';
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';

const app = createApp();

describe('TripLanka Backend API Integration Tests', () => {
  let superAdminToken = '';
  let managerToken = '';
  let travelerToken = '';
  let travelerRefresh = '';
  let driverToken = '';
  let createdRequestId = '';
  let createdQuotationId = '';
  let createdBookingId = '';
  let secondBookingId = '';
  let testVehicleId = '';
  let testDriverId = '';

  const uniqueEmail = `apitest_${Date.now()}@example.com`;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /api/v1/health returns healthy with connected PostgreSQL', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('registers a traveler, logs in, rotates refresh token, and enforces RBAC', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Liam',
      lastName: 'OConnor',
      email: uniqueEmail,
      phone: '+353 87 123 4567',
      country: 'Ireland',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    travelerToken = reg.body.data.accessToken;
    travelerRefresh = reg.body.data.refreshToken;

    // Refresh token rotation
    const ref = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: travelerRefresh });
    expect(ref.status).toBe(200);
    expect(ref.body.data.refreshToken).not.toBe(travelerRefresh);
    travelerToken = ref.body.data.accessToken;

    // Traveler cannot access admin user list (403)
    const forbidden = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${travelerToken}`);
    expect(forbidden.status).toBe(403);

    // Super Admin login
    const saLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'superadmin@triplanka.com',
      password: 'TripLanka@2026!',
    });
    expect(saLogin.status).toBe(200);
    superAdminToken = saLogin.body.data.accessToken;

    const mgrLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'manager@triplanka.com',
      password: 'TripLanka@2026!',
    });
    expect(mgrLogin.status).toBe(200);
    managerToken = mgrLogin.body.data.accessToken;

    const drvLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'driver1@triplanka.com',
      password: 'TripLanka@2026!',
    });
    expect(drvLogin.status).toBe(200);
    driverToken = drvLogin.body.data.accessToken;
  });

  it('supports metadata dynamic form upsert, publishing, and runtime bootstrap', async () => {
    const formKey = `custom_survey_${Date.now()}`;
    const created = await request(app)
      .post('/api/v1/metadata/forms')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        key: formKey,
        moduleKey: 'travel_requests',
        name: 'Post-Trip Feedback Form',
        submitLabel: 'Save Feedback',
        fields: [
          { fieldKey: 'overallRating', label: 'Overall Rating', fieldType: 'number', isRequired: true, sortOrder: 1 },
        ],
      });
    expect(created.status).toBe(200);
    expect(created.body.data.key).toBe(formKey);

    const fetched = await request(app).get(`/api/v1/metadata/forms/${formKey}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.fields.length).toBe(1);
  });

  it('runs complete travel request -> itinerary -> quotation -> approval -> booking -> payment flow', async () => {
    // 1. Traveler submits travel request
    const trRes = await request(app)
      .post('/api/v1/travel-requests')
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({
        arrivalDate: '2027-05-10',
        departureDate: '2027-05-15',
        arrivalAirport: 'CMB - Bandaranaike International Airport',
        adultsCount: 2,
        childrenCount: 1,
        preferredVehicleType: 'SUV',
        travelInterests: ['Wildlife', 'Beaches'],
      });
    expect(trRes.status).toBe(201);
    createdRequestId = trRes.body.data.id;
    expect(trRes.body.data.status).toBe('SUBMITTED');

    // 2. Travel Manager reviews and moves to PLANNING
    const rev = await request(app)
      .post(`/api/v1/travel-requests/${createdRequestId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ toStatus: 'UNDER_REVIEW', comment: 'Assigned to team' });
    expect(rev.status).toBe(200);

    // 3. Create Itinerary
    const itRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        travelRequestId: createdRequestId,
        title: 'Custom Wildlife & Beach Tour',
        totalDays: 5,
        status: 'SHARED',
        days: [
          {
            dayNumber: 1,
            title: 'Arrival & Negombo',
            activities: [{ title: 'Airport Pickup', startTime: '09:00', durationMinutes: 60, sortOrder: 1 }],
          },
        ],
      });
    expect(itRes.status).toBe(201);

    // 4. Create and send Quotation
    const qRes = await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        travelRequestId: createdRequestId,
        currencyCode: 'USD',
        discountAmount: 50,
        items: [
          { category: 'VEHICLE', title: 'Private SUV 5 Days', quantity: 5, unitPrice: 100 },
          { category: 'DRIVER', title: 'Chauffeur Guide', quantity: 5, unitPrice: 40 },
        ],
      });
    expect(qRes.status).toBe(201);
    expect(Number(qRes.body.data.totalAmount)).toBe(650);
    createdQuotationId = qRes.body.data.id;

    const sendRes = await request(app)
      .post(`/api/v1/quotations/${createdQuotationId}/send`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(sendRes.status).toBe(200);
    expect(sendRes.body.data.status).toBe('SENT');

    // 5. Traveler accepts quotation -> Booking auto-created
    const acceptRes = await request(app)
      .post(`/api/v1/quotations/${createdQuotationId}/respond`)
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({ action: 'ACCEPT' });
    expect(acceptRes.status).toBe(200);

    const qDetail = await request(app)
      .get(`/api/v1/quotations/${createdQuotationId}`)
      .set('Authorization', `Bearer ${managerToken}`);
    createdBookingId = qDetail.body.data.booking.id;
    expect(createdBookingId).toBeTruthy();

    // 6. Confirm Booking
    const conf = await request(app)
      .post(`/api/v1/bookings/${createdBookingId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ toStatus: 'CONFIRMED', notes: 'Confirmed for testing' });
    expect(conf.status).toBe(200);

    // 7. Record Advance Payment
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        bookingId: createdBookingId,
        paymentType: 'ADVANCE',
        paymentMethod: 'BANK_TRANSFER',
        amount: 200,
        currencyCode: 'USD',
        referenceNo: 'TEST-WIRE-01',
      });
    expect(payRes.status).toBe(201);
    expect(Number(payRes.body.data.amountLkr)).toBe(60000);
  });

  it('prevents overlapping double-booking of vehicles and drivers', async () => {
    // Create a second booking for overlapping dates (2027-05-12 to 2027-05-16)
    const tr2 = await request(app)
      .post('/api/v1/travel-requests')
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({
        arrivalDate: '2027-05-12',
        departureDate: '2027-05-16',
        adultsCount: 2,
      });
    const q2 = await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        travelRequestId: tr2.body.data.id,
        currencyCode: 'USD',
        items: [{ category: 'VEHICLE', title: 'SUV', quantity: 4, unitPrice: 100 }],
      });
    await request(app).post(`/api/v1/quotations/${q2.body.data.id}/send`).set('Authorization', `Bearer ${managerToken}`);
    await request(app).post(`/api/v1/quotations/${q2.body.data.id}/respond`).set('Authorization', `Bearer ${travelerToken}`).send({ action: 'ACCEPT' });
    const q2Detail = await request(app).get(`/api/v1/quotations/${q2.body.data.id}`).set('Authorization', `Bearer ${managerToken}`);
    secondBookingId = q2Detail.body.data.booking.id;

    // Register fresh test vehicle & use seeded driver
    const vehRes = await request(app)
      .post('/api/v1/vehicles')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        registrationNumber: `WP-TEST-${Date.now().toString().slice(-4)}`,
        category: 'SUV',
        brand: 'Toyota',
        model: 'Fortuner',
        manufacturingYear: 2023,
        passengerCapacity: 5,
        luggageCapacity: 5,
        fuelType: 'Diesel',
      });
    expect(vehRes.status).toBe(201);
    testVehicleId = vehRes.body.data.id;

    const drvRes = await request(app)
      .post('/api/v1/drivers')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        fullName: 'Test Driver Overlap',
        phone: '+94 77 999 0000',
        licenseNumber: `LIC-TEST-${Date.now()}`,
        licenseExpiry: '2029-12-31',
      });
    expect(drvRes.status).toBe(201);
    testDriverId = drvRes.body.data.id;

    // Assign vehicle & driver to booking 1 -> OK
    const vAssign1 = await request(app)
      .post(`/api/v1/vehicles/${testVehicleId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ bookingId: createdBookingId });
    expect(vAssign1.status).toBe(201);

    const dAssign1 = await request(app)
      .post(`/api/v1/drivers/${testDriverId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ bookingId: createdBookingId });
    expect(dAssign1.status).toBe(201);

    // Attempt overlapping vehicle & driver assignment on booking 2 -> 409 CONFLICT
    const vAssign2 = await request(app)
      .post(`/api/v1/vehicles/${testVehicleId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ bookingId: secondBookingId });
    expect(vAssign2.status).toBe(409);

    const dAssign2 = await request(app)
      .post(`/api/v1/drivers/${testDriverId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ bookingId: secondBookingId });
    expect(dAssign2.status).toBe(409);

    // Driver portal can view assigned trip
    const portal = await request(app)
      .get('/api/v1/drivers/portal/me')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(portal.status).toBe(200);
    expect(portal.body.data.assignments.length).toBeGreaterThan(0);
  });

  it('manages custom domains, enforces DNS guard, activates with override, and updates CORS/resolve', async () => {
    const customDomain = `tours-${Date.now()}.example-srilanka.com`;

    const invalid = await request(app)
      .post('/api/v1/domains')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ domain: 'invalid_domain_without_tld', expectedTarget: 'app.triplanka.com' });
    expect(invalid.status).toBe(422);

    const created = await request(app)
      .post('/api/v1/domains')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ domain: `https://${customDomain}/`, expectedTarget: 'app.triplanka.com' });
    expect(created.status).toBe(201);
    expect(created.body.data.domain).toBe(customDomain);
    const domainId = created.body.data.id;

    // Cannot activate without DNS verification or forceOverride
    const blocked = await request(app)
      .post(`/api/v1/domains/${domainId}/activate`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ forceOverride: false });
    expect(blocked.status).toBe(422);

    // Activate with forceOverride (Cloudflare proxy / staging override)
    const activated = await request(app)
      .post(`/api/v1/domains/${domainId}/activate`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ forceOverride: true });
    expect(activated.status).toBe(200);
    expect(activated.body.data.status).toBe('ACTIVE');

    // Public host resolve + dynamic CORS header check
    const resolved = await request(app).get(`/api/v1/domains/resolve?host=${customDomain}`);
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.matchedDomain.domain).toBe(customDomain);

    const corsCheck = await request(app)
      .get('/api/v1/settings/public')
      .set('Origin', `https://${customDomain}`);
    expect(corsCheck.status).toBe(200);
    expect(corsCheck.headers['access-control-allow-origin']).toBe(`https://${customDomain}`);

    // Set primary and deactivate cleanly
    const prim = await request(app)
      .post(`/api/v1/domains/${domainId}/primary`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(prim.status).toBe(200);
    expect(prim.body.data.isPrimary).toBe(true);

    const deact = await request(app)
      .post(`/api/v1/domains/${domainId}/deactivate`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(deact.status).toBe(200);
    expect(deact.body.data.status).toBe('DISABLED');
  });
});
