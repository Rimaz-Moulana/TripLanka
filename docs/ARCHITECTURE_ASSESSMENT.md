# TripLanka — Existing Project Audit & Reference Architecture Assessment

## 1. Existing `TripLankaNew` Application Audit

### Technology Stack Observed
- **Framework**: Next.js `16.2.6` (App Router) with React `19.2.4` and TypeScript `5.x`.
- **Styling & UI**: Tailwind CSS v4 (`@tailwindcss/postcss`), `tailwindcss-animate`, `@base-ui/react`, `lucide-react`, `framer-motion`, `embla-carousel-react`, `next-pwa`.
- **Routes Audited**:
  - `/` (`src/app/page.tsx`) — Public landing page composed of `Navbar`, `HeroSection`, `SearchForm`, `PopularTours`, `WhyChooseUs`, `Destinations`, CTA banner, `Testimonials`, `Footer`.
  - `/tours` (`src/app/tours/page.tsx`) — Tour package listing with client-side category filter.
  - `/tours/[slug]` (`src/app/tours/[slug]/page.tsx`) — Tour package detail view with static itinerary tabs and sticky inquiry card.
  - `/about` (`src/app/about/page.tsx`) — Static company story and stats.
  - `/contact` (`src/app/contact/page.tsx`) — Static contact cards and un-wired form.
- **Data & Persistence**:
  - All tour packages, destinations, and testimonials are hardcoded in `src/lib/data.ts`.
  - `BookingModal.tsx` and `SearchForm.tsx` redirect directly to WhatsApp (`wa.me`) or `mailto:` without storing inquiries or travel requests.
  - No backend API, no PostgreSQL database, no authentication, no RBAC, no admin dashboard, no traveler/driver portals, and no metadata engine exist yet.

### Reusable Assets Preserved
- Public marketing layout, visual identity (Ocean Blue `--primary`, Palm Green `--secondary`, clean rounded cards), `public/images/*` destination photography, and reusable UI primitives in `src/components/ui/*`.

---

## 2. Reference `PhysicsPro LMS` Architecture Assessment

From inspecting `d:\antigravity\Physics-lms`, the following proven architectural patterns are adapted into TripLanka's Node.js + PostgreSQL + Next.js stack:

1. **Modular Monolith with Clean Layering**:
   - Thin API Controllers/Routes (input validation via Zod, auth/permission guards, HTTP status mapping).
   - Application Services (business workflows, transaction orchestration, DTO mapping).
   - Repositories / Persistence (`PrismaClient` over normalized PostgreSQL tables + `JSONB` for metadata).
   - Domain Rules (pure functions for overlap detection, quotation pricing, workflow transitions).
2. **Metadata-Driven Configuration Engine**:
   - `SiteSetting` key/JSONB store driving live branding, theme tokens, homepage configuration, and email/provider settings without redeployment.
   - `ModuleCatalog` + `ModuleAccessProvider` + backend `requireModule` middleware allowing Super Admin to enable/disable modules and configure fields/forms dynamically.
   - Centralized audit logging (`EntitlementAuditLog` pattern -> `metadata_audit_logs` & `audit_logs`) tracking every configuration and business state change.
3. **Live CMS & Dynamic Branding**:
   - `BrandingProvider` + `ThemeProvider` hydrating server/client state from public settings endpoints (`/api/v1/public/branding`, `/api/v1/public/theme`, `/api/v1/public/cms`).
   - Draft/published lifecycle and Super Admin preview before publishing to the live site.
4. **Cookie + JWT Session Security**:
   - HttpOnly cookie / Bearer JWT token handling with refresh token rotation, session tracking, and Next.js 16 `proxy.ts` route protection.
