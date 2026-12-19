# TripLanka User & Administrator Guide

## Seeded Accounts (Default Password: `TripLanka@2026!`)
| Role | Email | Portal |
|---|---|---|
| Super Admin | `superadmin@triplanka.com` | `/admin` |
| Admin | `admin@triplanka.com` | `/admin` |
| Travel Manager | `manager@triplanka.com` | `/admin` |
| Travel Coordinator | `coordinator@triplanka.com` | `/admin` |
| Finance Officer | `finance@triplanka.com` | `/admin` |
| Customer Support | `support@triplanka.com` | `/admin` |
| Driver | `driver1@triplanka.com` | `/driver` |
| Traveler | `traveler@example.com` | `/portal` |

## Key Operational Workflows
1. **Travel Request → Itinerary → Quotation → Booking**:
   - Traveler registers at `/register` and submits a custom request at `/portal/requests/new`.
   - Travel Manager reviews in `/admin/requests`, builds a day-by-day itinerary at `/admin/itineraries`, and sends an itemized quotation at `/admin/bookings`.
   - Traveler approves the quotation at `/portal/quotations`, automatically creating a `PENDING` booking.
2. **Conflict-Free Fleet & Driver Dispatch**:
   - In `/admin/bookings`, confirm the booking and assign a vehicle and driver. Overlapping date assignments are rejected (`409 Conflict`) inside serializable PostgreSQL transactions.
3. **Driver Execution**:
   - Driver signs into `/driver` on mobile/desktop to view pickup info, itinerary, and tap `Accept` → `Start Trip` → `Complete Trip`.
4. **Super Admin Metadata & CMS Control**:
   - `/admin/metadata`: Toggle modules, add dynamic form/module fields, inspect workflows, rollback versions.
   - `/admin/cms`: Edit Home/About/Services copy, SEO, FAQs, Testimonials, and publish live.
   - `/admin/settings`: Manage company details, branding, theme colors, and maintenance mode.
