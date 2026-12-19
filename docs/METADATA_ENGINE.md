# TripLanka Metadata-Driven Architecture Guide

## Overview
Inspired by PhysicsPro LMS's configuration-first design, TripLanka separates **normalized relational business tables** (`travelers`, `travel_requests`, `itineraries`, `vehicles`, `drivers`, `quotations`, `bookings`, `payments`, `expenses`) from **metadata configuration tables** stored in PostgreSQL with `JSONB` payloads.

## Core Metadata Entities
- `modules` & `module_fields`: Runtime feature toggles (`isEnabled`) and custom extension attributes (`customFields` JSONB on core records).
- `form_definitions` & `form_fields`: Dynamic forms (`travel_request_intake`, `public_contact_form`) rendered client-side via `DynamicFormRenderer` using React Hook Form + dynamically built Zod schemas.
- `workflow_definitions` & `workflow_transitions`: Server-enforced status state machines (`travel_request`) validating transitions and allowed roles on every `/transition` call.
- `menu_definitions`, `page_definitions`, `dashboard_widgets`, `report_definitions`: Permission- and module-aware navigation menus, portal widgets, and configurable CSV/printable reports.
- `system_settings`, `email_templates`, `notification_templates`: Live branding, theme CSS tokens (`--primary`, `--secondary`), localization, maintenance mode, and event templates.
- `metadata_versions` & `metadata_audit_logs`: Full version snapshots on create/update/publish with one-click rollback (`POST /api/v1/metadata/rollback`) and immutable change logs.
- `metadataCache`: In-memory cache invalidated automatically upon module toggle, form publish, or setting update.
