# TripLanka — Target System & Metadata-Driven Architecture

## 1. Modular Monolith Architecture

TripLanka runs as a **Single Node.js Backend** (`backend/`) + **Single PostgreSQL Database** + **Next.js 16 App Router Frontend** (`src/`).

```mermaid
flowchart TD
    Web["Next.js 16 Frontend (Public CMS, Traveler Portal, Driver Portal, Super Admin)"] -->|REST JSON /api/v1| Api["Node.js + Express + TypeScript Modular Monolith"]
    subgraph ApiModules["Independent Business Modules"]
        Auth["auth & users/rbac"]
        Meta["metadata & settings"]
        Travel["travelers, requests, destinations, itineraries"]
        Fleet["vehicles & drivers"]
        Ops["quotations, bookings, payments, expenses"]
        Cms["cms & media uploads"]
        Sys["notifications & reports"]
    end
    Api --> ApiModules
    ApiModules -->|Prisma ORM + Transactions| PG[("PostgreSQL 16 (Normalized Tables + JSONB Metadata)")]
```

### Layering Within Each Module
- `*.routes.ts`: Express router, rate limiters, JWT authentication, RBAC permission guard, module-enabled guard.
- `*.validation.ts`: Zod schemas for params, query, and body validation.
- `*.controller.ts`: Thin HTTP adapters extracting validated inputs & actor context, returning uniform `{ success, data, meta }` / RFC-style `{ success: false, error }` envelopes.
- `*.service.ts`: Business rules, workflow transitions, transactional integrity (`prisma.$transaction`), audit logging, and notification dispatch.
- `*.repository.ts` (or Prisma data-access helpers): Encapsulated relational queries with explicit field selection and indexing.

---

## 2. Metadata-Driven Architecture

Core business entities live in **normalized PostgreSQL tables**; configurable schemas, rules, layouts, and content extensions live in **JSONB** columns on dedicated metadata tables:

- **`modules` & `module_fields`**: Toggleable platform modules (`travel_requests`, `itineraries`, `vehicles`, `drivers`, `quotations`, `bookings`, `finance`, `cms`, `reports`, `notifications`) and custom dynamic fields per module.
- **`form_definitions` & `form_fields`**: Dynamic form schemas (e.g., Traveler Registration, Travel Request Intake, Vehicle Inspection, Driver Onboarding, Contact Inquiry) rendered dynamically in React using React Hook Form + Zod generated from metadata.
- **`page_definitions`, `menu_definitions`, `dashboard_widgets`, `report_definitions`**: Dynamic navigation menus (public/admin/traveler/driver), page layout configs, role-aware dashboard KPI/chart widgets, and configurable report filters/columns.
- **`workflow_definitions` & `workflow_transitions`**: Configurable state machines (`travel_request`, `quotation`, `booking`) enforcing valid transitions and allowed roles on the server.
- **`system_settings`, `email_templates`, `notification_templates`, `application_configurations`**: Live site branding, currency/localization, maintenance mode, theme tokens, and template bodies with variable placeholders.
- **Governance**:
  - `status`: `DRAFT` vs `PUBLISHED` (public/operational consumers read published configs; admins edit drafts and preview).
  - `metadata_versions`: Snapshot history per entity with one-click rollback.
  - `metadata_audit_logs`: Immutable record of actor, entity type, diff/snapshot, and timestamp.
  - `MetadataCache`: In-memory TTL cache invalidated automatically on publish/rollback/update.

---

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : granted
    users ||--o{ user_sessions : owns
    users ||--o| travelers : profile
    users ||--o| drivers : profile

    travelers ||--o{ travel_requests : submits
    travel_requests ||--o{ travel_request_destinations : targets
    destinations ||--o{ travel_request_destinations : selected
    destinations ||--o{ attractions : contains
    travel_requests ||--o{ itineraries : spawns
    itineraries ||--o{ itinerary_days : has
    itinerary_days ||--o{ itinerary_activities : schedules

    travel_requests ||--o{ quotations : receives
    quotations ||--o{ quotation_items : itemizes
    quotations ||--o| bookings : converts_to
    bookings ||--o{ booking_status_history : tracks

    vehicles ||--o{ vehicle_assignments : scheduled_for
    bookings ||--o{ vehicle_assignments : uses
    drivers ||--o{ driver_assignments : scheduled_for
    bookings ||--o{ driver_assignments : uses
    vehicles ||--o{ vehicle_maintenance : logs
    vehicles ||--o{ vehicle_documents : stores
    drivers ||--o{ driver_documents : stores

    bookings ||--o{ payments : collects
    bookings ||--o{ refunds : refunds
    bookings ||--o{ expenses : incurs
    vehicles ||--o{ expenses : incurs
    drivers ||--o{ expenses : incurs

    modules ||--o{ module_fields : defines
    form_definitions ||--o{ form_fields : defines
    workflow_definitions ||--o{ workflow_transitions : defines
```

---

## 4. Critical Business Invariants
1. **Zero Double-Booking**: Vehicle and driver assignments execute inside serializable/locked PostgreSQL transactions checking overlapping `[startDate, endDate]` intervals across active assignments (`ASSIGNED`, `ON_TRIP`, `CONFIRMED`).
2. **Server-Authoritative Workflows**: All status changes on travel requests, quotations, and bookings validate against published `workflow_transitions` and the actor's role permissions.
3. **Currency Integrity**: Monetary records store `amount` + `currencyCode` + `exchangeRateToLkr` + computed `amountLkr` (operational base currency = `LKR`), with configurable display currencies (`USD`, `EUR`, `GBP`, `AUD`, `LKR`).
4. **Least-Privilege Data Protection**: Passwords hashed with Argon2id; refresh tokens hashed and rotated; passport numbers encrypted/masked when returned to unauthorized roles; sensitive secrets never logged.
