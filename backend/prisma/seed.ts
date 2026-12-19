import { PrismaClient, VehicleCategory, VehicleStatus } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

const ROLES = [
  { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Full platform configuration and operational control', isSystem: true },
  { code: 'ADMIN', name: 'Administrator', description: 'Operations and team administration', isSystem: true },
  { code: 'TRAVEL_MANAGER', name: 'Travel Manager', description: 'Manages itineraries, requests, fleet & drivers', isSystem: true },
  { code: 'TRAVEL_COORDINATOR', name: 'Travel Coordinator', description: 'Coordinates travel requests, drivers & guest schedules', isSystem: true },
  { code: 'DRIVER', name: 'Driver', description: 'Accesses assigned trips and updates trip execution status', isSystem: true },
  { code: 'TOUR_GUIDE', name: 'Tour Guide', description: 'Accesses itineraries and guided trip assignments', isSystem: true },
  { code: 'FINANCE_OFFICER', name: 'Finance Officer', description: 'Manages quotations, payments, expenses, refunds & revenue reports', isSystem: true },
  { code: 'CUSTOMER_SUPPORT', name: 'Customer Support', description: 'Handles traveler inquiries, support and request updates', isSystem: true },
  { code: 'TRAVELER', name: 'Traveler', description: 'International guest portal user', isSystem: true },
];

const PERMISSIONS: Array<{ code: string; moduleKey: string; action: string; description: string }> = [
  // Identity & Admin
  { code: 'users.read', moduleKey: 'users', action: 'read', description: 'View user accounts' },
  { code: 'users.manage', moduleKey: 'users', action: 'manage', description: 'Create, edit, activate/deactivate users' },
  { code: 'roles.read', moduleKey: 'roles', action: 'read', description: 'View roles and permissions' },
  { code: 'roles.manage', moduleKey: 'roles', action: 'manage', description: 'Create roles and assign permissions' },
  // Metadata & Settings
  { code: 'metadata.read', moduleKey: 'metadata', action: 'read', description: 'View metadata definitions' },
  { code: 'metadata.manage', moduleKey: 'metadata', action: 'manage', description: 'Edit draft metadata, forms, workflows, widgets' },
  { code: 'metadata.publish', moduleKey: 'metadata', action: 'publish', description: 'Publish or rollback metadata versions' },
  { code: 'settings.read', moduleKey: 'settings', action: 'read', description: 'View system settings' },
  { code: 'settings.manage', moduleKey: 'settings', action: 'manage', description: 'Update general, branding, localization, maintenance settings' },
  // CMS
  { code: 'cms.read', moduleKey: 'cms', action: 'read', description: 'View CMS drafts and media' },
  { code: 'cms.manage', moduleKey: 'cms', action: 'manage', description: 'Edit website pages, sections, FAQs, testimonials' },
  { code: 'cms.publish', moduleKey: 'cms', action: 'publish', description: 'Publish website CMS changes live' },
  // Travelers & Requests
  { code: 'travelers.read', moduleKey: 'travelers', action: 'read', description: 'View traveler profiles' },
  { code: 'travelers.manage', moduleKey: 'travelers', action: 'manage', description: 'Update traveler profiles' },
  { code: 'travel_requests.read', moduleKey: 'travel_requests', action: 'read', description: 'View travel requests' },
  { code: 'travel_requests.create', moduleKey: 'travel_requests', action: 'create', description: 'Submit travel requests' },
  { code: 'travel_requests.update', moduleKey: 'travel_requests', action: 'update', description: 'Update and comment on travel requests' },
  { code: 'travel_requests.assign', moduleKey: 'travel_requests', action: 'assign', description: 'Assign travel requests to coordinators' },
  { code: 'travel_requests.transition', moduleKey: 'travel_requests', action: 'approve', description: 'Transition travel request workflow status' },
  // Destinations & Itineraries
  { code: 'destinations.read', moduleKey: 'destinations', action: 'read', description: 'View destinations, attractions & packages' },
  { code: 'destinations.manage', moduleKey: 'destinations', action: 'manage', description: 'Manage destinations, attractions & packages' },
  { code: 'itineraries.read', moduleKey: 'itineraries', action: 'read', description: 'View itineraries' },
  { code: 'itineraries.manage', moduleKey: 'itineraries', action: 'manage', description: 'Create, edit, duplicate & share itineraries' },
  // Fleet & Drivers
  { code: 'vehicles.read', moduleKey: 'vehicles', action: 'read', description: 'View fleet vehicles & availability' },
  { code: 'vehicles.manage', moduleKey: 'vehicles', action: 'manage', description: 'Manage fleet vehicles, documents & maintenance' },
  { code: 'vehicles.assign', moduleKey: 'vehicles', action: 'assign', description: 'Assign vehicles to bookings' },
  { code: 'drivers.read', moduleKey: 'drivers', action: 'read', description: 'View drivers & schedules' },
  { code: 'drivers.manage', moduleKey: 'drivers', action: 'manage', description: 'Manage driver profiles & documents' },
  { code: 'drivers.assign', moduleKey: 'drivers', action: 'assign', description: 'Assign drivers to bookings' },
  { code: 'driver_portal.access', moduleKey: 'drivers', action: 'read', description: 'Access driver portal & update assigned trip status' },
  // Quotations & Bookings
  { code: 'quotations.read', moduleKey: 'quotations', action: 'read', description: 'View quotations' },
  { code: 'quotations.manage', moduleKey: 'quotations', action: 'manage', description: 'Create, version & send quotations' },
  { code: 'quotations.respond', moduleKey: 'quotations', action: 'approve', description: 'Approve or reject received quotations' },
  { code: 'bookings.read', moduleKey: 'bookings', action: 'read', description: 'View bookings' },
  { code: 'bookings.manage', moduleKey: 'bookings', action: 'manage', description: 'Confirm, update, complete or cancel bookings' },
  // Finance
  { code: 'payments.read', moduleKey: 'finance', action: 'read', description: 'View payment & refund records' },
  { code: 'payments.manage', moduleKey: 'finance', action: 'manage', description: 'Record payments & process refunds' },
  { code: 'expenses.read', moduleKey: 'finance', action: 'read', description: 'View operational/fleet/driver expenses' },
  { code: 'expenses.manage', moduleKey: 'finance', action: 'manage', description: 'Record & manage expenses' },
  // Notifications, Reports & Audit
  { code: 'notifications.read', moduleKey: 'notifications', action: 'read', description: 'Read own notifications' },
  { code: 'notifications.manage', moduleKey: 'notifications', action: 'manage', description: 'Manage notification templates & send notifications' },
  { code: 'reports.read', moduleKey: 'reports', action: 'read', description: 'View operational & financial reports' },
  { code: 'reports.export', moduleKey: 'reports', action: 'export', description: 'Export reports to CSV/PDF' },
  { code: 'audit.read', moduleKey: 'audit', action: 'read', description: 'View system audit logs & login history' },
];

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: PERMISSIONS.map((p) => p.code),
  ADMIN: PERMISSIONS.filter((p) => !p.code.startsWith('metadata.publish')).map((p) => p.code),
  TRAVEL_MANAGER: [
    'travelers.read', 'travelers.manage',
    'travel_requests.read', 'travel_requests.update', 'travel_requests.assign', 'travel_requests.transition',
    'destinations.read', 'destinations.manage',
    'itineraries.read', 'itineraries.manage',
    'vehicles.read', 'vehicles.manage', 'vehicles.assign',
    'drivers.read', 'drivers.manage', 'drivers.assign',
    'quotations.read', 'quotations.manage',
    'bookings.read', 'bookings.manage',
    'payments.read', 'expenses.read', 'expenses.manage',
    'notifications.read', 'reports.read', 'reports.export',
  ],
  TRAVEL_COORDINATOR: [
    'travelers.read',
    'travel_requests.read', 'travel_requests.update', 'travel_requests.transition',
    'destinations.read',
    'itineraries.read', 'itineraries.manage',
    'vehicles.read', 'vehicles.assign',
    'drivers.read', 'drivers.assign',
    'quotations.read', 'quotations.manage',
    'bookings.read', 'bookings.manage',
    'notifications.read',
  ],
  DRIVER: ['driver_portal.access', 'itineraries.read', 'notifications.read'],
  TOUR_GUIDE: ['itineraries.read', 'destinations.read', 'bookings.read', 'notifications.read'],
  FINANCE_OFFICER: [
    'travelers.read', 'travel_requests.read',
    'quotations.read', 'quotations.manage',
    'bookings.read',
    'payments.read', 'payments.manage',
    'expenses.read', 'expenses.manage',
    'reports.read', 'reports.export',
    'notifications.read',
  ],
  CUSTOMER_SUPPORT: [
    'travelers.read', 'travel_requests.read', 'travel_requests.update',
    'bookings.read', 'quotations.read', 'itineraries.read',
    'cms.read', 'notifications.read',
  ],
  TRAVELER: [
    'travel_requests.create', 'travel_requests.read', 'travel_requests.update',
    'itineraries.read', 'quotations.read', 'quotations.respond',
    'bookings.read', 'payments.read', 'destinations.read', 'notifications.read',
  ],
};

async function main() {
  console.log('Seeding TripLanka database...');

  // 1. Roles & Permissions
  const roleByCode = new Map<string, string>();
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, isSystem: r.isSystem },
      create: r,
    });
    roleByCode.set(r.code, role.id);
  }

  const permByCode = new Map<string, string>();
  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: { moduleKey: p.moduleKey, action: p.action, description: p.description },
      create: p,
    });
    permByCode.set(p.code, perm.id);
  }

  for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_MAP)) {
    const roleId = roleByCode.get(roleCode);
    if (!roleId) continue;
    for (const permCode of permCodes) {
      const permissionId = permByCode.get(permCode);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId },
      });
    }
  }

  // 2. Demo & Operational Users
  const defaultPassHash = await argon2.hash('TripLanka@2026!');
  const seedUsers = [
    { email: 'superadmin@triplanka.com', firstName: 'Nimal', lastName: 'Perera', role: 'SUPER_ADMIN', phone: '+94 77 100 0001', country: 'Sri Lanka' },
    { email: 'admin@triplanka.com', firstName: 'Kavindi', lastName: 'Silva', role: 'ADMIN', phone: '+94 77 100 0002', country: 'Sri Lanka' },
    { email: 'manager@triplanka.com', firstName: 'Roshan', lastName: 'Fernando', role: 'TRAVEL_MANAGER', phone: '+94 77 100 0003', country: 'Sri Lanka' },
    { email: 'coordinator@triplanka.com', firstName: 'Tharushi', lastName: 'Jayawardena', role: 'TRAVEL_COORDINATOR', phone: '+94 77 100 0004', country: 'Sri Lanka' },
    { email: 'finance@triplanka.com', firstName: 'Dilshan', lastName: 'Ratnayake', role: 'FINANCE_OFFICER', phone: '+94 77 100 0005', country: 'Sri Lanka' },
    { email: 'support@triplanka.com', firstName: 'Amaya', lastName: 'Wickramasinghe', role: 'CUSTOMER_SUPPORT', phone: '+94 77 100 0006', country: 'Sri Lanka' },
    { email: 'driver1@triplanka.com', firstName: 'Ruwan', lastName: 'Bandara', role: 'DRIVER', phone: '+94 77 200 0001', country: 'Sri Lanka' },
    { email: 'driver2@triplanka.com', firstName: 'Saman', lastName: 'Kumara', role: 'DRIVER', phone: '+94 77 200 0002', country: 'Sri Lanka' },
    { email: 'traveler@example.com', firstName: 'Sarah', lastName: 'Jenkins', role: 'TRAVELER', phone: '+44 7700 900123', country: 'United Kingdom' },
  ];

  const userMap = new Map<string, string>();
  for (const u of seedUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { firstName: u.firstName, lastName: u.lastName, phone: u.phone, country: u.country, emailVerified: true, status: 'ACTIVE' },
      create: {
        email: u.email,
        passwordHash: defaultPassHash,
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.phone,
        country: u.country,
        emailVerified: true,
        emailVerifiedAt: new Date(),
        status: 'ACTIVE',
      },
    });
    userMap.set(u.email, user.id);

    const roleId = roleByCode.get(u.role);
    if (roleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId } },
        update: {},
        create: { userId: user.id, roleId },
      });
    }
  }

  // Ensure Traveler profile exists for traveler@example.com
  const travelerUserId = userMap.get('traveler@example.com')!;
  const traveler = await prisma.traveler.upsert({
    where: { userId: travelerUserId },
    update: {},
    create: {
      userId: travelerUserId,
      nationality: 'British',
      preferredLanguage: 'en',
      emergencyContact: '+44 7700 900999 (Mark Jenkins)',
      travelPreferences: {
        interests: ['Cultural Heritage', 'Wildlife', 'Beaches'],
        accommodationTier: 'Boutique & 4-Star',
        dietary: 'No restrictions',
      },
    },
  });

  // 3. Currencies & Exchange Rates (LKR base)
  const currencies = [
    { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs.', isBase: true, rateToLkr: 1 },
    { code: 'USD', name: 'US Dollar', symbol: '$', isBase: false, rateToLkr: 300 },
    { code: 'EUR', name: 'Euro', symbol: '€', isBase: false, rateToLkr: 325 },
    { code: 'GBP', name: 'British Pound', symbol: '£', isBase: false, rateToLkr: 380 },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', isBase: false, rateToLkr: 198 },
  ];
  for (const c of currencies) {
    await prisma.currency.upsert({
      where: { code: c.code },
      update: { name: c.name, symbol: c.symbol, isBase: c.isBase },
      create: { code: c.code, name: c.name, symbol: c.symbol, isBase: c.isBase, isActive: true },
    });
    const existingRate = await prisma.exchangeRate.findFirst({ where: { currencyCode: c.code, isCurrent: true } });
    if (!existingRate) {
      await prisma.exchangeRate.create({
        data: { currencyCode: c.code, rateToLkr: c.rateToLkr, isCurrent: true },
      });
    }
  }

  // 4. Metadata Modules & Fields
  const modulesData = [
    { key: 'travel_requests', name: 'Travel Requests', category: 'Travel', icon: 'Compass', sortOrder: 1, description: 'Inbound tourist custom trip requests and approvals' },
    { key: 'itineraries', name: 'Sri Lanka Itineraries', category: 'Travel', icon: 'Map', sortOrder: 2, description: 'Multi-day itinerary builder, templates & sharing' },
    { key: 'destinations', name: 'Destinations & Packages', category: 'Travel', icon: 'MapPin', sortOrder: 3, description: 'Sri Lankan destinations, attractions & curated packages' },
    { key: 'vehicles', name: 'Fleet Management', category: 'Operations', icon: 'Car', sortOrder: 4, description: 'Company vehicles, documents, maintenance & conflict-free dispatch' },
    { key: 'drivers', name: 'Driver Management', category: 'Operations', icon: 'UserCheck', sortOrder: 5, description: 'Driver profiles, licenses, schedules & driver portal' },
    { key: 'quotations', name: 'Quotations', category: 'Finance', icon: 'FileText', sortOrder: 6, description: 'Multi-currency itemized quotations and approvals' },
    { key: 'bookings', name: 'Bookings', category: 'Operations', icon: 'CalendarCheck', sortOrder: 7, description: 'Confirmed trips, assignments and lifecycle tracking' },
    { key: 'finance', name: 'Finance & Payments', category: 'Finance', icon: 'Wallet', sortOrder: 8, description: 'Payments, advances, balances, expenses & refunds' },
    { key: 'cms', name: 'Website CMS', category: 'Growth', icon: 'Globe', sortOrder: 9, description: 'Public website pages, hero banners, FAQs & SEO' },
    { key: 'reports', name: 'Reporting & Analytics', category: 'Analytics', icon: 'BarChart3', sortOrder: 10, description: 'Configurable operational and revenue reports' },
    { key: 'notifications', name: 'Notifications', category: 'System', icon: 'Bell', sortOrder: 11, description: 'Email, In-App, SMS and WhatsApp template notifications' },
  ];

  for (const m of modulesData) {
    await prisma.module.upsert({
      where: { key: m.key },
      update: { name: m.name, category: m.category, icon: m.icon, sortOrder: m.sortOrder, description: m.description },
      create: { ...m, isEnabled: true, isCore: m.category === 'Travel', status: 'PUBLISHED', version: 1 },
    });
  }

  // Add default custom metadata fields on travel_requests module
  const trModule = await prisma.module.findUnique({ where: { key: 'travel_requests' } });
  if (trModule) {
    const trFields = [
      { fieldKey: 'arrivalAirport', label: 'Arrival Airport', fieldType: 'select', isRequired: true, isSystem: true, sortOrder: 1, options: ['CMB - Bandaranaike International Airport', 'HRI - Mattala Rajapaksa International Airport'] },
      { fieldKey: 'preferredVehicleType', label: 'Preferred Vehicle Category', fieldType: 'select', isRequired: false, isSystem: true, sortOrder: 2, options: ['SEDAN', 'SUV', 'LUXURY', 'VAN', 'MINI_BUS'] },
      { fieldKey: 'accommodationPref', label: 'Accommodation Preference', fieldType: 'select', isRequired: false, isSystem: true, sortOrder: 3, options: ['Boutique Hotels', '4-Star Resorts', '5-Star Luxury', 'Eco Lodges & Villas', 'Budget / Homestays'] },
      { fieldKey: 'simCardRequired', label: 'Airport Tourist SIM Card Needed', fieldType: 'boolean', isRequired: false, isSystem: false, sortOrder: 4, defaultValue: true },
    ];
    for (const f of trFields) {
      await prisma.moduleField.upsert({
        where: { moduleId_fieldKey: { moduleId: trModule.id, fieldKey: f.fieldKey } },
        update: {},
        create: { moduleId: trModule.id, ...f },
      });
    }
  }

  // 5. Dynamic Form Definitions
  const travelRequestForm = await prisma.formDefinition.upsert({
    where: { key: 'travel_request_intake' },
    update: {},
    create: {
      key: 'travel_request_intake',
      moduleKey: 'travel_requests',
      name: 'Sri Lanka Custom Trip Request Form',
      description: 'Metadata-driven intake form for international travelers requesting custom Sri Lanka tours.',
      submitLabel: 'Submit Travel Request',
      status: 'PUBLISHED',
      version: 1,
      layout: { columns: 2 },
    },
  });

  const trFormFields = [
    { fieldKey: 'arrivalDate', label: 'Arrival Date', fieldType: 'date', section: 'Flight & Dates', colSpan: 1, isRequired: true, sortOrder: 1 },
    { fieldKey: 'departureDate', label: 'Departure Date', fieldType: 'date', section: 'Flight & Dates', colSpan: 1, isRequired: true, sortOrder: 2 },
    { fieldKey: 'arrivalAirport', label: 'Arrival Airport', fieldType: 'select', section: 'Flight & Dates', colSpan: 1, isRequired: true, sortOrder: 3, options: ['CMB - Bandaranaike International Airport', 'HRI - Mattala Rajapaksa International Airport'] },
    { fieldKey: 'arrivalFlightNumber', label: 'Arrival Flight Number', fieldType: 'text', placeholder: 'e.g. UL 504', section: 'Flight & Dates', colSpan: 1, isRequired: false, sortOrder: 4 },
    { fieldKey: 'adultsCount', label: 'Adults', fieldType: 'number', section: 'Travelers & Preferences', colSpan: 1, isRequired: true, sortOrder: 5, validationRules: { min: 1, max: 40 }, defaultValue: 2 },
    { fieldKey: 'childrenCount', label: 'Children', fieldType: 'number', section: 'Travelers & Preferences', colSpan: 1, isRequired: false, sortOrder: 6, validationRules: { min: 0, max: 20 }, defaultValue: 0 },
    { fieldKey: 'preferredVehicleType', label: 'Preferred Vehicle', fieldType: 'select', section: 'Travelers & Preferences', colSpan: 1, isRequired: false, sortOrder: 7, options: ['SEDAN', 'SUV', 'LUXURY', 'VAN', 'MINI_BUS'] },
    { fieldKey: 'accommodationPref', label: 'Accommodation Preference', fieldType: 'select', section: 'Travelers & Preferences', colSpan: 1, isRequired: false, sortOrder: 8, options: ['Boutique Hotels', '4-Star Resorts', '5-Star Luxury', 'Eco Lodges', 'Budget Friendly'] },
    { fieldKey: 'budgetRange', label: 'Estimated Budget Range (USD)', fieldType: 'select', section: 'Travelers & Preferences', colSpan: 1, isRequired: false, sortOrder: 9, options: ['$500 - $1,000', '$1,000 - $2,500', '$2,500 - $5,000', '$5,000+ Luxury'] },
    { fieldKey: 'travelInterests', label: 'Travel Interests', fieldType: 'multiselect', section: 'Interests & Notes', colSpan: 2, isRequired: false, sortOrder: 10, options: ['Wildlife', 'Beaches', 'Cultural heritage', 'Adventure', 'Hiking', 'Mountains', 'Historical places', 'Religious destinations', 'Photography', 'Food and culinary experiences', 'Ayurveda and wellness', 'Family tourism', 'Honeymoon packages'] },
    { fieldKey: 'specialRequirements', label: 'Special Requirements (Dietary, Accessibility, Child Seat)', fieldType: 'textarea', section: 'Interests & Notes', colSpan: 2, isRequired: false, sortOrder: 11 },
    { fieldKey: 'additionalNotes', label: 'Additional Notes & Must-Visit Places', fieldType: 'textarea', section: 'Interests & Notes', colSpan: 2, isRequired: false, sortOrder: 12 },
  ];

  for (const ff of trFormFields) {
    await prisma.formField.upsert({
      where: { formId_fieldKey: { formId: travelRequestForm.id, fieldKey: ff.fieldKey } },
      update: {},
      create: { formId: travelRequestForm.id, ...ff },
    });
  }

  // Contact Inquiry dynamic form
  const contactForm = await prisma.formDefinition.upsert({
    where: { key: 'public_contact_form' },
    update: {},
    create: {
      key: 'public_contact_form',
      moduleKey: 'cms',
      name: 'Public Contact & Quick Inquiry Form',
      description: 'Configurable contact inquiry form on the public website.',
      submitLabel: 'Send Inquiry',
      status: 'PUBLISHED',
      version: 1,
      layout: { columns: 2 },
    },
  });
  for (const ff of [
    { fieldKey: 'name', label: 'Full Name', fieldType: 'text', colSpan: 1, isRequired: true, sortOrder: 1, placeholder: 'John Doe' },
    { fieldKey: 'email', label: 'Email Address', fieldType: 'email', colSpan: 1, isRequired: true, sortOrder: 2, placeholder: 'john@example.com' },
    { fieldKey: 'phone', label: 'WhatsApp / Phone Number', fieldType: 'phone', colSpan: 1, isRequired: false, sortOrder: 3, placeholder: '+44 7700 900123' },
    { fieldKey: 'subject', label: 'Subject', fieldType: 'text', colSpan: 1, isRequired: false, sortOrder: 4, placeholder: 'Private 10-Day Sri Lanka Tour' },
    { fieldKey: 'message', label: 'Your Message', fieldType: 'textarea', colSpan: 2, isRequired: true, sortOrder: 5, placeholder: 'Tell us about your travel dates and interests...' },
  ]) {
    await prisma.formField.upsert({
      where: { formId_fieldKey: { formId: contactForm.id, fieldKey: ff.fieldKey } },
      update: {},
      create: { formId: contactForm.id, ...ff },
    });
  }

  // 6. Workflows & Transitions
  const trWorkflow = await prisma.workflowDefinition.upsert({
    where: { key: 'travel_request' },
    update: {},
    create: {
      key: 'travel_request',
      name: 'Travel Request Lifecycle',
      entityType: 'TravelRequest',
      initialStatus: 'SUBMITTED',
      status: 'PUBLISHED',
      version: 1,
      statuses: [
        { code: 'DRAFT', label: 'Draft', color: 'slate', isTerminal: false },
        { code: 'SUBMITTED', label: 'Submitted', color: 'blue', isTerminal: false },
        { code: 'UNDER_REVIEW', label: 'Under Review', color: 'indigo', isTerminal: false },
        { code: 'PLANNING', label: 'Planning', color: 'cyan', isTerminal: false },
        { code: 'QUOTATION_SENT', label: 'Quotation Sent', color: 'amber', isTerminal: false },
        { code: 'APPROVED', label: 'Approved', color: 'emerald', isTerminal: false },
        { code: 'CONFIRMED', label: 'Confirmed', color: 'green', isTerminal: false },
        { code: 'IN_PROGRESS', label: 'In Progress', color: 'teal', isTerminal: false },
        { code: 'COMPLETED', label: 'Completed', color: 'emerald', isTerminal: true },
        { code: 'ON_HOLD', label: 'On Hold', color: 'orange', isTerminal: false },
        { code: 'REJECTED', label: 'Rejected', color: 'red', isTerminal: true },
        { code: 'CANCELLED', label: 'Cancelled', color: 'rose', isTerminal: true },
      ],
    },
  });

  const trTransitions = [
    { fromStatus: 'DRAFT', toStatus: 'SUBMITTED', actionLabel: 'Submit Request', allowedRoles: ['TRAVELER', 'ADMIN', 'SUPER_ADMIN'], sortOrder: 1 },
    { fromStatus: 'SUBMITTED', toStatus: 'UNDER_REVIEW', actionLabel: 'Start Review', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'CUSTOMER_SUPPORT'], sortOrder: 2 },
    { fromStatus: 'UNDER_REVIEW', toStatus: 'PLANNING', actionLabel: 'Move to Planning', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR'], sortOrder: 3 },
    { fromStatus: 'PLANNING', toStatus: 'QUOTATION_SENT', actionLabel: 'Mark Quotation Sent', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER'], sortOrder: 4 },
    { fromStatus: 'QUOTATION_SENT', toStatus: 'APPROVED', actionLabel: 'Approve Proposal', allowedRoles: ['TRAVELER', 'ADMIN', 'TRAVEL_MANAGER'], sortOrder: 5 },
    { fromStatus: 'APPROVED', toStatus: 'CONFIRMED', actionLabel: 'Confirm Trip', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'FINANCE_OFFICER'], sortOrder: 6 },
    { fromStatus: 'CONFIRMED', toStatus: 'IN_PROGRESS', actionLabel: 'Start Trip', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'DRIVER'], sortOrder: 7 },
    { fromStatus: 'IN_PROGRESS', toStatus: 'COMPLETED', actionLabel: 'Complete Trip', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'DRIVER'], sortOrder: 8 },
    { fromStatus: 'UNDER_REVIEW', toStatus: 'ON_HOLD', actionLabel: 'Put On Hold', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER'], requiresComment: true, sortOrder: 9 },
    { fromStatus: 'ON_HOLD', toStatus: 'UNDER_REVIEW', actionLabel: 'Resume Review', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER'], sortOrder: 10 },
    { fromStatus: 'UNDER_REVIEW', toStatus: 'REJECTED', actionLabel: 'Reject Request', allowedRoles: ['ADMIN', 'TRAVEL_MANAGER'], requiresComment: true, sortOrder: 11 },
    { fromStatus: 'SUBMITTED', toStatus: 'CANCELLED', actionLabel: 'Cancel Request', allowedRoles: ['TRAVELER', 'ADMIN', 'TRAVEL_MANAGER'], sortOrder: 12 },
    { fromStatus: 'QUOTATION_SENT', toStatus: 'CANCELLED', actionLabel: 'Cancel Request', allowedRoles: ['TRAVELER', 'ADMIN', 'TRAVEL_MANAGER'], sortOrder: 13 },
  ];

  for (const t of trTransitions) {
    await prisma.workflowTransition.upsert({
      where: { workflowId_fromStatus_toStatus: { workflowId: trWorkflow.id, fromStatus: t.fromStatus, toStatus: t.toStatus } },
      update: {},
      create: { workflowId: trWorkflow.id, ...t },
    });
  }

  // 7. System Settings (General, Branding, Theme, Localization, Maintenance)
  const settings = [
    {
      key: 'general',
      category: 'general',
      value: {
        applicationName: 'TripLanka',
        tagline: 'Discover Paradise in Sri Lanka',
        companyName: 'TripLanka Tours & Travels (Pvt) Ltd',
        registrationNo: 'SLTDA/TD/2026/0184',
        email: 'hello@triplanka.com',
        phone: '+94 77 123 4567',
        whatsapp: '+94756001237',
        address: '123 Galle Road, Colombo 03, Sri Lanka',
        defaultCountry: 'Sri Lanka',
        baseCurrency: 'LKR',
        displayCurrency: 'USD',
        timezone: 'Asia/Colombo',
        dateFormat: 'yyyy-MM-dd',
        language: 'en',
        socialLinks: {
          facebook: 'https://facebook.com/triplanka',
          instagram: 'https://instagram.com/triplanka',
          twitter: 'https://x.com/triplanka',
        },
      },
    },
    {
      key: 'branding',
      category: 'branding',
      value: {
        siteName: 'TripLanka',
        siteTagline: 'Sri Lanka Private Tours & Fleet',
        logoUrl: '/launchericon-192x192.png',
        faviconUrl: '/favicon.ico',
        footerTagline: 'Your gateway to discovering the wonders of Sri Lanka. From golden beaches to misty mountains, we curate unforgettable travel experiences with our private fleet and certified drivers.',
        footerCopyright: 'TripLanka Tours & Travels (Pvt) Ltd. All rights reserved.',
      },
    },
    {
      key: 'theme',
      category: 'theme',
      value: {
        primaryColor: '#0c5a8a', // Deep Ocean Blue
        secondaryColor: '#1b7a57', // Tropical Green
        accentColor: '#d9a441', // Subtle Gold
        sandSurfaceColor: '#f8f5ef', // Warm Sand
        defaultMode: 'light',
        allowUserModeToggle: true,
      },
    },
    {
      key: 'maintenance',
      category: 'maintenance',
      value: {
        enabled: false,
        message: 'We are currently performing scheduled maintenance. Please check back shortly.',
      },
    },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, category: s.category, value: s.value, status: 'PUBLISHED', version: 1 },
    });
  }

  // 8. Menu Definitions
  const menus = [
    // Public Header
    { menuGroup: 'public_header', key: 'pub_home', label: 'Home', href: '/', sortOrder: 1 },
    { menuGroup: 'public_header', key: 'pub_tours', label: 'Tours', href: '/tours', sortOrder: 2 },
    { menuGroup: 'public_header', key: 'pub_destinations', label: 'Destinations', href: '/destinations', sortOrder: 3 },
    { menuGroup: 'public_header', key: 'pub_services', label: 'Services', href: '/services', sortOrder: 4 },
    { menuGroup: 'public_header', key: 'pub_about', label: 'About Us', href: '/about', sortOrder: 5 },
    { menuGroup: 'public_header', key: 'pub_contact', label: 'Contact', href: '/contact', sortOrder: 6 },
    // Admin Sidebar
    { menuGroup: 'admin_sidebar', key: 'adm_overview', label: 'Overview', href: '/admin', icon: 'LayoutDashboard', sortOrder: 1 },
    { menuGroup: 'admin_sidebar', key: 'adm_requests', label: 'Travel Requests', href: '/admin/requests', icon: 'Compass', moduleKey: 'travel_requests', requiredPermission: 'travel_requests.read', sortOrder: 2 },
    { menuGroup: 'admin_sidebar', key: 'adm_itineraries', label: 'Itineraries', href: '/admin/itineraries', icon: 'Map', moduleKey: 'itineraries', requiredPermission: 'itineraries.read', sortOrder: 3 },
    { menuGroup: 'admin_sidebar', key: 'adm_destinations', label: 'Destinations & Packages', href: '/admin/destinations', icon: 'MapPin', moduleKey: 'destinations', requiredPermission: 'destinations.read', sortOrder: 4 },
    { menuGroup: 'admin_sidebar', key: 'adm_vehicles', label: 'Fleet Vehicles', href: '/admin/vehicles', icon: 'Car', moduleKey: 'vehicles', requiredPermission: 'vehicles.read', sortOrder: 5 },
    { menuGroup: 'admin_sidebar', key: 'adm_drivers', label: 'Drivers', href: '/admin/drivers', icon: 'UserCheck', moduleKey: 'drivers', requiredPermission: 'drivers.read', sortOrder: 6 },
    { menuGroup: 'admin_sidebar', key: 'adm_quotations', label: 'Quotations & Bookings', href: '/admin/bookings', icon: 'CalendarCheck', moduleKey: 'bookings', requiredPermission: 'bookings.read', sortOrder: 7 },
    { menuGroup: 'admin_sidebar', key: 'adm_finance', label: 'Finance & Payments', href: '/admin/finance', icon: 'Wallet', moduleKey: 'finance', requiredPermission: 'payments.read', sortOrder: 8 },
    { menuGroup: 'admin_sidebar', key: 'adm_cms', label: 'Website CMS', href: '/admin/cms', icon: 'Globe', moduleKey: 'cms', requiredPermission: 'cms.read', sortOrder: 9 },
    { menuGroup: 'admin_sidebar', key: 'adm_reports', label: 'Reports & Analytics', href: '/admin/reports', icon: 'BarChart3', moduleKey: 'reports', requiredPermission: 'reports.read', sortOrder: 10 },
    { menuGroup: 'admin_sidebar', key: 'adm_users', label: 'Users & Roles', href: '/admin/users', icon: 'Users', requiredPermission: 'users.read', sortOrder: 11 },
    { menuGroup: 'admin_sidebar', key: 'adm_metadata', label: 'Metadata Engine', href: '/admin/metadata', icon: 'Sliders', requiredPermission: 'metadata.read', sortOrder: 12 },
    { menuGroup: 'admin_sidebar', key: 'adm_settings', label: 'Settings & Audit', href: '/admin/settings', icon: 'Settings', requiredPermission: 'settings.read', sortOrder: 13 },
  ];

  for (const m of menus) {
    await prisma.menuDefinition.upsert({
      where: { key: m.key },
      update: { label: m.label, href: m.href, icon: m.icon, sortOrder: m.sortOrder, moduleKey: m.moduleKey ?? null, requiredPermission: m.requiredPermission ?? null },
      create: { ...m, isVisible: true, status: 'PUBLISHED' },
    });
  }

  // 9. Dashboard Widgets & Report Definitions
  const widgets = [
    { key: 'kpi_travelers', title: 'Registered Travelers', widgetType: 'stat_card', dataSource: 'summary.totalTravelers', targetPortal: 'admin', sortOrder: 1, colSpan: 1 },
    { key: 'kpi_requests', title: 'Pending Travel Requests', widgetType: 'stat_card', dataSource: 'summary.pendingRequests', targetPortal: 'admin', sortOrder: 2, colSpan: 1 },
    { key: 'kpi_bookings', title: 'Confirmed & Active Trips', widgetType: 'stat_card', dataSource: 'summary.confirmedTrips', targetPortal: 'admin', sortOrder: 3, colSpan: 1 },
    { key: 'kpi_fleet', title: 'Available Vehicles & Drivers', widgetType: 'stat_card', dataSource: 'summary.availableResources', targetPortal: 'admin', sortOrder: 4, colSpan: 1 },
    { key: 'kpi_revenue', title: 'Total Revenue (LKR)', widgetType: 'stat_card', dataSource: 'summary.totalRevenueLkr', targetPortal: 'admin', sortOrder: 5, colSpan: 2 },
    { key: 'recent_activities', title: 'Recent Operational Activity', widgetType: 'list', dataSource: 'summary.recentAuditLogs', targetPortal: 'admin', sortOrder: 6, colSpan: 2 },
  ];
  for (const w of widgets) {
    await prisma.dashboardWidget.upsert({
      where: { key: w.key },
      update: {},
      create: { ...w, isVisible: true, status: 'PUBLISHED' },
    });
  }

  const reports = [
    { key: 'travel_requests', name: 'Travel Requests Report', category: 'Operations', dataSource: 'travel_requests', columns: ['referenceNumber', 'travelerName', 'status', 'arrivalDate', 'travelersCount', 'budgetRange'], filters: ['status', 'dateRange'] },
    { key: 'booking_statistics', name: 'Bookings & Trips Report', category: 'Operations', dataSource: 'bookings', columns: ['bookingReference', 'travelerName', 'status', 'startDate', 'endDate', 'totalAmountLkr', 'paidAmountLkr'], filters: ['status', 'dateRange'] },
    { key: 'revenue_summary', name: 'Revenue & Payments Report', category: 'Finance', dataSource: 'payments', columns: ['receiptNumber', 'bookingReference', 'paymentType', 'paymentMethod', 'amount', 'currencyCode', 'amountLkr', 'paidAt'], filters: ['dateRange', 'paymentMethod'] },
    { key: 'expense_summary', name: 'Fleet & Operational Expenses', category: 'Finance', dataSource: 'expenses', columns: ['title', 'category', 'amountLkr', 'expenseDate'], filters: ['category', 'dateRange'] },
    { key: 'vehicle_utilization', name: 'Vehicle Utilization Report', category: 'Fleet', dataSource: 'vehicles', columns: ['registrationNumber', 'category', 'brand', 'model', 'status', 'assignmentCount'], filters: ['category', 'status'] },
    { key: 'driver_utilization', name: 'Driver Utilization Report', category: 'Fleet', dataSource: 'drivers', columns: ['fullName', 'licenseNumber', 'employmentStatus', 'assignmentCount', 'rating'], filters: ['employmentStatus'] },
    { key: 'popular_destinations', name: 'Popular Destinations Report', category: 'Analytics', dataSource: 'destinations', columns: ['name', 'province', 'requestCount'], filters: [] },
    { key: 'outstanding_payments', name: 'Outstanding Payments Report', category: 'Finance', dataSource: 'outstanding_payments', columns: ['bookingReference', 'travelerName', 'totalAmountLkr', 'paidAmountLkr', 'outstandingLkr'], filters: [] },
  ];
  for (const r of reports) {
    await prisma.reportDefinition.upsert({
      where: { key: r.key },
      update: {},
      create: { ...r, isVisible: true, status: 'PUBLISHED', version: 1 },
    });
  }

  // 10. Notification & Email Templates
  const notifEvents = [
    { eventKey: 'TRAVELER_REGISTERED', name: 'New Traveler Registration', titleTpl: 'Welcome to TripLanka, {{firstName}}!', bodyTpl: 'Your TripLanka traveler account is active. Start planning your Sri Lanka journey.' },
    { eventKey: 'TRAVEL_REQUEST_SUBMITTED', name: 'New Travel Request', titleTpl: 'Travel Request {{referenceNumber}} Submitted', bodyTpl: 'We received your Sri Lanka trip request ({{referenceNumber}}). Our travel team will review it shortly.' },
    { eventKey: 'TRAVEL_REQUEST_ASSIGNED', name: 'Request Assigned', titleTpl: 'Request {{referenceNumber}} Assigned', bodyTpl: 'Travel request {{referenceNumber}} has been assigned to {{assigneeName}}.' },
    { eventKey: 'QUOTATION_GENERATED', name: 'Quotation Generated', titleTpl: 'Quotation {{quotationNumber}} Ready', bodyTpl: 'Your personalized Sri Lanka quotation {{quotationNumber}} is ready for review.' },
    { eventKey: 'QUOTATION_APPROVED', name: 'Quotation Approved', titleTpl: 'Quotation {{quotationNumber}} Approved', bodyTpl: 'Traveler approved quotation {{quotationNumber}}.' },
    { eventKey: 'BOOKING_CONFIRMED', name: 'Booking Confirmed', titleTpl: 'Booking {{bookingReference}} Confirmed', bodyTpl: 'Your Sri Lanka trip {{bookingReference}} is confirmed for {{startDate}}.' },
    { eventKey: 'DRIVER_ASSIGNED', name: 'Driver Assigned', titleTpl: 'Trip Assigned: {{bookingReference}}', bodyTpl: 'Driver {{driverName}} has been assigned to booking {{bookingReference}}.' },
    { eventKey: 'TRIP_REMINDER', name: 'Trip Reminder', titleTpl: 'Upcoming Trip Reminder: {{bookingReference}}', bodyTpl: 'Your Sri Lanka adventure starts soon on {{startDate}}.' },
    { eventKey: 'PAYMENT_RECEIVED', name: 'Payment Received', titleTpl: 'Payment Receipt {{receiptNumber}}', bodyTpl: 'Payment of {{amount}} {{currencyCode}} received for booking {{bookingReference}}.' },
    { eventKey: 'TRIP_COMPLETED', name: 'Trip Completed', titleTpl: 'Trip {{bookingReference}} Completed', bodyTpl: 'Thank you for traveling with TripLanka! We would love your feedback.' },
    { eventKey: 'BOOKING_CANCELLED', name: 'Booking Cancelled', titleTpl: 'Booking {{bookingReference}} Cancelled', bodyTpl: 'Booking {{bookingReference}} has been cancelled.' },
  ];

  for (const nt of notifEvents) {
    await prisma.notificationTemplate.upsert({
      where: { eventKey: nt.eventKey },
      update: {},
      create: { ...nt, emailSubj: nt.titleTpl, emailHtml: `<p>${nt.bodyTpl}</p>`, isActive: true },
    });
    await prisma.emailTemplate.upsert({
      where: { key: nt.eventKey },
      update: {},
      create: {
        key: nt.eventKey,
        name: nt.name,
        subject: nt.titleTpl,
        bodyHtml: `<div style="font-family:sans-serif;padding:20px;"><h2>${nt.titleTpl}</h2><p>${nt.bodyTpl}</p><p>Warm regards,<br/>TripLanka Team</p></div>`,
        bodyText: `${nt.titleTpl}\n\n${nt.bodyTpl}\n\nTripLanka Team`,
        status: 'PUBLISHED',
      },
    });
  }

  // 11. Sri Lanka Destinations & Attractions
  const destinationsData = [
    { slug: 'colombo', name: 'Colombo', province: 'Western', region: 'West Coast', summary: 'Vibrant commercial capital blending colonial heritage, oceanfront promenades & dining.', description: 'Colombo offers bustling markets in Pettah, serene Galle Face Green sunsets, historic Dutch Hospital dining, and contemporary Sri Lankan hospitality.', imageUrl: '/images/colombo.png', bestSeason: 'Year-round', isFeatured: true, sortOrder: 1, highlights: ['Galle Face Green', 'Gangaramaya Temple', 'Independence Square', 'Pettah Market'] },
    { slug: 'kandy', name: 'Kandy', province: 'Central', region: 'Hill Country', summary: 'Sacred hill capital home to the Temple of the Tooth Relic & lush botanical gardens.', description: 'Nestled around Kandy Lake and misty hills, Kandy is Sri Lanka’s cultural heartland featuring Kandyan dance performances and Peradeniya Royal Botanical Gardens.', imageUrl: '/images/kandy.png', bestSeason: 'Dec - Apr', isFeatured: true, sortOrder: 2, highlights: ['Temple of the Sacred Tooth Relic', 'Royal Botanical Gardens', 'Kandy Lake Walk'] },
    { slug: 'sigiriya', name: 'Sigiriya', province: 'Central', region: 'Cultural Triangle', summary: 'UNESCO World Heritage 5th-century Lion Rock fortress rising above emerald jungle.', description: 'Climb the ancient sky citadel of King Kashyapa adorned with frescoes, mirror wall, and panoramic water gardens.', imageUrl: '/images/sigiriya.png', bestSeason: 'Jan - Sep', isFeatured: true, sortOrder: 3, highlights: ['Sigiriya Lion Rock', 'Pidurangala Rock Sunrise', 'Minneriya Elephant Gathering'] },
    { slug: 'dambulla', name: 'Dambulla', province: 'Central', region: 'Cultural Triangle', summary: 'Ancient golden rock cave temples housing over 150 Buddha statues and murals.', description: 'A sacred pilgrimage site with five remarkable cave sanctuaries dating back to the 1st century BC.', imageUrl: '/images/sigiriya.png', bestSeason: 'Jan - Sep', isFeatured: false, sortOrder: 4, highlights: ['Dambulla Cave Temple', 'Golden Temple', 'Ibbankatuwa Megalithic Tombs'] },
    { slug: 'ella', name: 'Ella', province: 'Uva', region: 'Hill Country', summary: 'Iconic misty mountain village famous for Nine Arch Bridge, tea trails & Little Adam’s Peak.', description: 'Arrive via the world-famous Kandy-to-Ella scenic railway and hike cloud-kissed ridges overlooking waterfalls and emerald tea estates.', imageUrl: '/images/ella.png', bestSeason: 'Jan - May', isFeatured: true, sortOrder: 5, highlights: ['Nine Arch Bridge', 'Little Adam’s Peak', 'Ravana Falls', 'Ella Rock'] },
    { slug: 'nuwara-eliya', name: 'Nuwara Eliya', province: 'Central', region: 'Hill Country', summary: 'Cool misty highlands dotted with Ceylon tea plantations and colonial bungalows.', description: 'Known as Little England, Nuwara Eliya offers tea factory tastings, Gregory Lake boating, and Horton Plains National Park.', imageUrl: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62', bestSeason: 'Feb - May', isFeatured: true, sortOrder: 6, highlights: ['Ceylon Tea Estates', 'Horton Plains & World’s End', 'Gregory Lake'] },
    { slug: 'galle', name: 'Galle', province: 'Southern', region: 'South Coast', summary: '16th-century UNESCO Dutch Fort with cobblestone alleys, cafes & lighthouse sunsets.', description: 'Explore boutique art galleries, rampart walks overlooking the Indian Ocean, and heritage architecture inside Galle Fort.', imageUrl: '/images/galle.png', bestSeason: 'Nov - Apr', isFeatured: true, sortOrder: 7, highlights: ['Galle Dutch Fort', 'Galle Lighthouse', 'Flag Rock Bastion'] },
    { slug: 'mirissa', name: 'Mirissa', province: 'Southern', region: 'South Coast', summary: 'Tropical palm-fringed bay renowned for blue whale watching & Coconut Tree Hill.', description: 'Relax on golden crescent beaches, surf beginner waves, and embark on early-morning blue whale and dolphin expeditions.', imageUrl: 'https://images.unsplash.com/photo-1540206395-68808572332f', bestSeason: 'Nov - Apr', isFeatured: false, sortOrder: 8, highlights: ['Whale Watching', 'Coconut Tree Hill', 'Secret Beach'] },
    { slug: 'yala-national-park', name: 'Yala National Park', province: 'Southern', region: 'South-East', summary: 'Premier wildlife safari destination famous for leopards, sloth bears & elephants.', description: 'Embark on dawn and dusk 4x4 jeep safaris across coastal lagoons, dry monsoon forests, and rocky outcrops.', imageUrl: 'https://images.unsplash.com/photo-1516466723877-e4ec1d736c8a', bestSeason: 'Feb - Jul', isFeatured: false, sortOrder: 9, highlights: ['Leopard Safari', 'Wild Elephants', 'Bird Watching'] },
    { slug: 'udawalawe', name: 'Udawalawe', province: 'Sabaragamuwa', region: 'South', summary: 'Guaranteed close encounters with wild Asian elephant herds and open grasslands.', description: 'Visit the Udawalawe Elephant Transit Home and enjoy uncrowded wildlife safaris around the scenic reservoir.', imageUrl: 'https://images.unsplash.com/photo-1516466723877-e4ec1d736c8a', bestSeason: 'Year-round', isFeatured: false, sortOrder: 10, highlights: ['Elephant Transit Home', 'Udawalawe Jeep Safari'] },
    { slug: 'anuradhapura', name: 'Anuradhapura', province: 'North Central', region: 'Cultural Triangle', summary: 'Ancient royal capital featuring colossal stupas and the sacred Sri Maha Bodhi.', description: 'Discover over two millennia of Buddhist civilization among monumental brick dagobas and stone-carved reservoirs.', imageUrl: '/images/sigiriya.png', bestSeason: 'Jan - Sep', isFeatured: false, sortOrder: 11, highlights: ['Jaya Sri Maha Bodhi', 'Ruwanwelisaya', 'Mihintale'] },
    { slug: 'polonnaruwa', name: 'Polonnaruwa', province: 'North Central', region: 'Cultural Triangle', summary: 'Medieval garden-city kingdom famed for the Gal Vihara rock Buddha carvings.', description: 'Cycle across well-preserved medieval palaces, council chambers, and colossal granite sculptures.', imageUrl: '/images/sigiriya.png', bestSeason: 'Jan - Sep', isFeatured: false, sortOrder: 12, highlights: ['Gal Vihara', 'Parakrama Samudra', 'Royal Palace Ruins'] },
    { slug: 'trincomalee', name: 'Trincomalee', province: 'Eastern', region: 'East Coast', summary: 'Turquoise east-coast bays, Pigeon Island snorkeling & historic Koneswaram Temple.', description: 'Ideal from May to October, Trincomalee boasts calm crystal waters at Nilaveli and Uppuveli.', imageUrl: 'https://images.unsplash.com/photo-1540206395-68808572332f', bestSeason: 'May - Oct', isFeatured: false, sortOrder: 13, highlights: ['Pigeon Island Marine Park', 'Nilaveli Beach', 'Koneswaram Temple'] },
    { slug: 'arugam-bay', name: 'Arugam Bay', province: 'Eastern', region: 'East Coast', summary: 'World-class point-break surf haven and laid-back bohemian coastal lagoon.', description: 'From April to October, Arugam Bay attracts surfers, lagoon kayakers, and Kumana wildlife explorers.', imageUrl: 'https://images.unsplash.com/photo-1540206395-68808572332f', bestSeason: 'May - Oct', isFeatured: false, sortOrder: 14, highlights: ['Main Point Surf', 'Pottuvil Lagoon Safari', 'Elephant Rock'] },
    { slug: 'bentota', name: 'Bentota', province: 'Southern', region: 'West Coast', summary: 'Serene river-meets-ocean resort town for water sports, Geoffrey Bawa gardens & river safaris.', description: 'Just south of Colombo, Bentota blends luxury beach resorts, Madu River mangrove boat rides, and turtle hatcheries.', imageUrl: '/images/galle.png', bestSeason: 'Nov - Apr', isFeatured: false, sortOrder: 15, highlights: ['Madu River Safari', 'Brief Garden', 'Bentota Water Sports'] },
  ];

  const destMap = new Map<string, string>();
  for (const d of destinationsData) {
    const dest = await prisma.destination.upsert({
      where: { slug: d.slug },
      update: {},
      create: d,
    });
    destMap.set(d.slug, dest.id);
  }

  // Sample attractions
  const sigiriyaId = destMap.get('sigiriya');
  const kandyId = destMap.get('kandy');
  const ellaId = destMap.get('ella');
  if (sigiriyaId && (await prisma.attraction.count({ where: { destinationId: sigiriyaId } })) === 0) {
    await prisma.attraction.createMany({
      data: [
        { destinationId: sigiriyaId, name: 'Sigiriya Lion Rock Fortress', category: 'Cultural', description: 'Morning ascent up the 5th-century UNESCO rock citadel.', estimatedHours: 3.5, entryFeeLkr: 10800 },
        { destinationId: sigiriyaId, name: 'Pidurangala Rock Sunrise Hike', category: 'Adventure', description: 'Panoramic sunrise viewpoint facing Lion Rock.', estimatedHours: 2.0, entryFeeLkr: 1000 },
      ],
    });
  }
  if (kandyId && (await prisma.attraction.count({ where: { destinationId: kandyId } })) === 0) {
    await prisma.attraction.createMany({
      data: [
        { destinationId: kandyId, name: 'Temple of the Sacred Tooth Relic', category: 'Cultural', description: 'Evening puja ceremony at Sri Lanka’s most revered Buddhist shrine.', estimatedHours: 2.0, entryFeeLkr: 2000 },
        { destinationId: kandyId, name: 'Peradeniya Royal Botanical Gardens', category: 'Scenic', description: '147-acre heritage gardens with giant bamboo and orchid house.', estimatedHours: 2.5, entryFeeLkr: 3000 },
      ],
    });
  }
  if (ellaId && (await prisma.attraction.count({ where: { destinationId: ellaId } })) === 0) {
    await prisma.attraction.createMany({
      data: [
        { destinationId: ellaId, name: 'Nine Arch Bridge', category: 'Scenic', description: 'Iconic colonial-era viaduct surrounded by tea hills.', estimatedHours: 1.5, entryFeeLkr: 0 },
        { destinationId: ellaId, name: 'Little Adam’s Peak Hike', category: 'Adventure', description: 'Accessible ridge hike with sweeping Ella Gap vistas.', estimatedHours: 2.0, entryFeeLkr: 0 },
      ],
    });
  }

  // 12. Tour Packages
  const packagesData = [
    {
      slug: 'beach-escape',
      title: '5 Days Beach Escape',
      category: 'Beach',
      durationDays: 5,
      durationLabel: '5 Days / 4 Nights',
      basePriceUsd: 499,
      basePriceLkr: 149700,
      imageUrl: 'https://images.unsplash.com/photo-1540206395-68808572332f',
      summary: 'Experience the golden sands and turquoise waters of Sri Lanka’s southern coast.',
      description: 'Relax along Bentota, Galle Fort, and Mirissa with private air-conditioned vehicle and dedicated driver-guide.',
      highlights: ['Mirissa Whale Watching', 'Galle Fort Tour', 'Bentota Water Sports'],
      inclusions: ['Private Air-Conditioned Vehicle', 'English-Speaking Chauffeur Guide', 'Airport Transfers', '4-Star Beachfront Breakfast'],
      exclusions: ['International Airfare', 'Personal Expenses', 'Whale Watching Boat Ticket'],
      isFeatured: true,
      sortOrder: 1,
    },
    {
      slug: 'cultural-heritage',
      title: '7 Days Cultural Heritage',
      category: 'Culture',
      durationDays: 7,
      durationLabel: '7 Days / 6 Nights',
      basePriceUsd: 750,
      basePriceLkr: 225000,
      imageUrl: '/images/sigiriya.png',
      summary: 'Journey through the ancient kingdoms and spiritual heart of the island.',
      description: 'Explore Anuradhapura, Sigiriya Lion Rock, Dambulla Cave Temple, and Kandy’s sacred heritage.',
      highlights: ['Sigiriya Rock Fortress', 'Kandy Temple of Tooth', 'Dambulla Cave Temple'],
      inclusions: ['Private Chauffeur Vehicle', 'Boutique Cultural Hotels', 'Daily Breakfast & Dinner', 'All Highway Tolls'],
      exclusions: ['International Flights', 'Site Entrance Tickets'],
      isFeatured: true,
      sortOrder: 2,
    },
    {
      slug: 'luxury-honeymoon',
      title: '10 Days Luxury Honeymoon',
      category: 'Honeymoon',
      durationDays: 10,
      durationLabel: '10 Days / 9 Nights',
      basePriceUsd: 1200,
      basePriceLkr: 360000,
      imageUrl: '/images/ella.png',
      summary: 'A romantic escape designed for unforgettable memories in paradise.',
      description: 'Private tea country retreats in Nuwara Eliya, scenic train rides to Ella, Yala safari, and Galle Fort sunsets.',
      highlights: ['Private Candlelight Dinner', 'Nuwara Eliya Tea Gardens', 'Ella Scenic Train Ride'],
      inclusions: ['Luxury Sedan / SUV', '5-Star & Boutique Villas', 'Scenic First-Class Train Tickets', 'Honeymoon Amenities'],
      exclusions: ['International Airfare', 'Alcoholic Beverages'],
      isFeatured: true,
      sortOrder: 3,
    },
    {
      slug: 'island-explorer',
      title: '14 Days Full Island Explorer',
      category: 'Adventure',
      durationDays: 14,
      durationLabel: '14 Days / 13 Nights',
      basePriceUsd: 1600,
      basePriceLkr: 480000,
      imageUrl: 'https://images.unsplash.com/photo-1516466723877-e4ec1d736c8a',
      summary: 'The ultimate Sri Lankan adventure covering every corner of the island.',
      description: 'From Cultural Triangle ruins to Misty Highlands, Yala Leopards, and East/South Coast beaches.',
      highlights: ['Yala Safari', 'Polonnaruwa Ruins', 'Trincomalee Beaches', 'Adam’s Peak Hike'],
      inclusions: ['Private Chauffeur Vehicle', '13 Nights Boutique Accommodations', 'Yala 4x4 Jeep Coordination', '24/7 Trip Support'],
      exclusions: ['International Airfare', 'Lunch & Personal Tips'],
      isFeatured: true,
      sortOrder: 4,
    },
  ];
  for (const pkg of packagesData) {
    await prisma.tourPackage.upsert({
      where: { slug: pkg.slug },
      update: {},
      create: pkg,
    });
  }

  // 13. Fleet Vehicles & Drivers
  const vehiclesData = [
    { registrationNumber: 'WP-CAB-4821', category: VehicleCategory.SEDAN, brand: 'Toyota', model: 'Premio', manufacturingYear: 2020, passengerCapacity: 3, luggageCapacity: 3, fuelType: 'Petrol', currentMileageKm: 48200, status: VehicleStatus.AVAILABLE, insuranceExpiry: new Date('2027-06-30'), revenueLicenseExpiry: new Date('2027-05-15') },
    { registrationNumber: 'WP-KDH-9910', category: VehicleCategory.VAN, brand: 'Toyota', model: 'HiAce KDH High Roof', manufacturingYear: 2022, passengerCapacity: 9, luggageCapacity: 10, fuelType: 'Diesel', currentMileageKm: 31500, status: VehicleStatus.AVAILABLE, insuranceExpiry: new Date('2027-08-20'), revenueLicenseExpiry: new Date('2027-07-10') },
    { registrationNumber: 'WP-SUV-7734', category: VehicleCategory.SUV, brand: 'Mitsubishi', model: 'Montero Sport', manufacturingYear: 2021, passengerCapacity: 5, luggageCapacity: 5, fuelType: 'Diesel', currentMileageKm: 41000, status: VehicleStatus.AVAILABLE, insuranceExpiry: new Date('2027-04-30'), revenueLicenseExpiry: new Date('2027-03-31') },
    { registrationNumber: 'WP-LUX-1008', category: VehicleCategory.LUXURY, brand: 'Mercedes-Benz', model: 'E-Class E200', manufacturingYear: 2023, passengerCapacity: 3, luggageCapacity: 3, fuelType: 'Hybrid', currentMileageKm: 14200, status: VehicleStatus.AVAILABLE, insuranceExpiry: new Date('2027-11-30'), revenueLicenseExpiry: new Date('2027-10-15') },
    { registrationNumber: 'WP-BUS-3312', category: VehicleCategory.MINI_BUS, brand: 'Toyota', model: 'Coaster Deluxe', manufacturingYear: 2021, passengerCapacity: 22, luggageCapacity: 22, fuelType: 'Diesel', currentMileageKm: 59000, status: VehicleStatus.UNDER_MAINTENANCE, insuranceExpiry: new Date('2027-02-28'), revenueLicenseExpiry: new Date('2027-02-15') },
  ];
  for (const v of vehiclesData) {
    await prisma.vehicle.upsert({
      where: { registrationNumber: v.registrationNumber },
      update: {},
      create: v,
    });
  }

  const d1UserId = userMap.get('driver1@triplanka.com')!;
  const d2UserId = userMap.get('driver2@triplanka.com')!;
  const driver1 = await prisma.driver.upsert({
    where: { licenseNumber: 'B4589120-SL' },
    update: {},
    create: {
      userId: d1UserId,
      fullName: 'Ruwan Bandara',
      phone: '+94 77 200 0001',
      email: 'driver1@triplanka.com',
      address: 'Negombo, Western Province, Sri Lanka',
      licenseNumber: 'B4589120-SL',
      licenseExpiry: new Date('2028-09-30'),
      languages: ['English', 'Sinhala', 'German (Basic)'],
      experienceYears: 9,
      emergencyContact: '+94 77 200 9901',
      employmentStatus: 'ACTIVE',
      isAvailable: true,
      rating: 4.95,
    },
  });
  await prisma.driver.upsert({
    where: { licenseNumber: 'B7821345-SL' },
    update: {},
    create: {
      userId: d2UserId,
      fullName: 'Saman Kumara',
      phone: '+94 77 200 0002',
      email: 'driver2@triplanka.com',
      address: 'Kandy, Central Province, Sri Lanka',
      licenseNumber: 'B7821345-SL',
      licenseExpiry: new Date('2028-03-15'),
      languages: ['English', 'Sinhala', 'Tamil'],
      experienceYears: 7,
      emergencyContact: '+94 77 200 9902',
      employmentStatus: 'ACTIVE',
      isAvailable: true,
      rating: 4.88,
    },
  });

  // 14. CMS Pages, Sections, Testimonials & FAQs
  const homeContent = {
    heroBadge: 'SLTDA Licensed Sri Lanka Travel Partner',
    heroTitle: 'Discover Paradise in Sri Lanka',
    heroSubtitle: 'Private chauffeur-driven tours, own modern fleet, curated itineraries, and local experts across the Pearl of the Indian Ocean.',
    heroVideoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-beach-waves-on-the-golden-sand-34563-large.mp4',
    heroPosterUrl: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=2000&auto=format&fit=crop',
    primaryCtaLabel: 'Plan My Custom Trip',
    secondaryCtaLabel: 'Explore Tour Packages',
    ctaBannerHeading: 'Ready to Plan Your Dream Vacation?',
    ctaBannerSubtitle: 'Submit your custom travel preferences and receive a personalized day-by-day itinerary and transparent quotation.',
  };

  const homePage = await prisma.websitePage.upsert({
    where: { slug: 'home' },
    update: {},
    create: {
      slug: 'home',
      title: 'Home',
      seoTitle: 'TripLanka | Discover Paradise in Sri Lanka',
      seoDescription: 'Premium Sri Lanka tourism platform with private company vehicles, certified drivers, custom itineraries, and seamless bookings.',
      seoKeywords: 'Sri Lanka private tours, Sri Lanka chauffeur driver, custom Sri Lanka itinerary, TripLanka',
      status: 'PUBLISHED',
      draftContent: homeContent,
      publishedContent: homeContent,
      publishedAt: new Date(),
    },
  });

  await prisma.websiteSection.upsert({
    where: { pageId_sectionKey: { pageId: homePage.id, sectionKey: 'hero' } },
    update: {},
    create: {
      pageId: homePage.id,
      sectionKey: 'hero',
      sectionType: 'hero',
      title: homeContent.heroTitle,
      subtitle: homeContent.heroSubtitle,
      sortOrder: 1,
      isVisible: true,
      status: 'PUBLISHED',
      draftPayload: homeContent,
      publishedPayload: homeContent,
    },
  });

  const aboutContent = {
    eyebrow: 'Established 2010 · Colombo, Sri Lanka',
    heading: 'Authentic Experiences, Personalized Chauffeur Service',
    story: 'TripLanka operates our own modern fleet of sedans, SUVs, luxury vehicles, and tour vans with SLTDA-trained English-speaking chauffeur guides. From airport pickup to farewell drop-off, every journey is crafted with care.',
    stats: [
      { label: 'Happy Travelers', value: '10,000+' },
      { label: 'Years Experience', value: '15+' },
      { label: 'Own Fleet & Guides', value: '50+' },
      { label: 'Custom Itineraries', value: '1,200+' },
    ],
  };

  await prisma.websitePage.upsert({
    where: { slug: 'about' },
    update: {},
    create: {
      slug: 'about',
      title: 'About Us',
      seoTitle: 'About TripLanka | Local Sri Lanka Travel Experts',
      seoDescription: 'Learn about TripLanka’s licensed fleet, experienced drivers, and bespoke Sri Lankan hospitality.',
      status: 'PUBLISHED',
      draftContent: aboutContent,
      publishedContent: aboutContent,
      publishedAt: new Date(),
    },
  });

  const servicesContent = {
    heading: 'Our Sri Lanka Travel Services',
    subtitle: 'Everything handled seamlessly by our dedicated local operations team.',
    services: [
      { title: 'Chauffeur-Driven Private Tours', description: 'Modern company-owned Sedan, SUV, Luxury, and KDH Van vehicles with certified drivers.' },
      { title: 'Bespoke Multi-Day Itineraries', description: 'Custom day-by-day plans tailored around wildlife, heritage, beaches, wellness, and cuisine.' },
      { title: 'Airport Transfers & VIP Meet', description: 'Punctual 24/7 pickups from Bandaranaike International Airport (CMB) and Mattala (HRI).' },
      { title: 'Scenic Train & Safari Coordination', description: 'Reserved hill-country railway tickets and private 4x4 Yala & Udawalawe jeep safaris.' },
    ],
  };

  await prisma.websitePage.upsert({
    where: { slug: 'services' },
    update: {},
    create: {
      slug: 'services',
      title: 'Services',
      seoTitle: 'Services | TripLanka Private Fleet & Tours',
      seoDescription: 'Chauffeur-driven tours, airport transfers, custom Sri Lanka itineraries, and safari coordination.',
      status: 'PUBLISHED',
      draftContent: servicesContent,
      publishedContent: servicesContent,
      publishedAt: new Date(),
    },
  });

  if ((await prisma.testimonial.count()) === 0) {
    await prisma.testimonial.createMany({
      data: [
        { authorName: 'Sarah Johnson', country: 'United Kingdom', rating: 5, quote: 'Our 10-day trip was perfectly organized. Ruwan was an extraordinary driver and the hotels were spotless!', avatarUrl: 'https://i.pravatar.cc/150?u=sarah', tripTitle: '10 Days Luxury Honeymoon', sortOrder: 1 },
        { authorName: 'Michael Chen', country: 'Singapore', rating: 5, quote: 'Sri Lanka is magical, and TripLanka made every transfer effortless. Sigiriya sunrise and Ella train were highlights.', avatarUrl: 'https://i.pravatar.cc/150?u=michael', tripTitle: '7 Days Cultural Heritage', sortOrder: 2 },
        { authorName: 'Emma Watson', country: 'Australia', rating: 5, quote: 'Transparent pricing, spotless KDH van, and flexible daily schedule. Highly recommend for families!', avatarUrl: 'https://i.pravatar.cc/150?u=emma', tripTitle: '14 Days Full Island Explorer', sortOrder: 3 },
      ],
    });
  }

  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: [
        { category: 'Booking & Pricing', question: 'Do you own your vehicles and employ your drivers directly?', answer: 'Yes! TripLanka operates its own regularly serviced fleet of sedans, SUVs, luxury cars, and vans with vetted, licensed English-speaking drivers.', sortOrder: 1 },
        { category: 'Booking & Pricing', question: 'Which currencies do you support for quotations and payments?', answer: 'Our operational base currency is LKR, and we provide clear itemized quotations and payment tracking in USD, EUR, GBP, AUD, or LKR.', sortOrder: 2 },
        { category: 'Visas & Arrival', question: 'Can you arrange Bandaranaike Airport (CMB) pickup at any hour?', answer: 'Yes, our drivers monitor your arrival flight number and provide 24/7 meet-and-greet airport pickups.', sortOrder: 3 },
        { category: 'Itineraries', question: 'Can I customize my itinerary before confirming the booking?', answer: 'Absolutely. After submitting a travel request, our travel manager builds an interactive day-by-day itinerary and quotation that you can review and approve online.', sortOrder: 4 },
      ],
    });
  }

  // 15. Sample Operational Records (Travel Request -> Itinerary -> Quotation -> Booking -> Assignment)
  const existingReq = await prisma.travelRequest.findUnique({ where: { referenceNumber: 'TR-2026-0001' } });
  if (!existingReq) {
    const managerId = userMap.get('manager@triplanka.com')!;
    const tr = await prisma.travelRequest.create({
      data: {
        referenceNumber: 'TR-2026-0001',
        travelerId: traveler.id,
        assignedToId: managerId,
        status: 'CONFIRMED',
        arrivalDate: new Date('2027-01-10T08:00:00Z'),
        departureDate: new Date('2027-01-15T18:00:00Z'),
        arrivalAirport: 'CMB - Bandaranaike International Airport',
        arrivalFlightNumber: 'UL 504',
        adultsCount: 2,
        childrenCount: 0,
        travelersCount: 2,
        preferredVehicleType: 'SUV',
        accommodationPref: '4-Star Resorts',
        budgetRange: '$1,000 - $2,500',
        travelDurationDays: 5,
        travelInterests: ['Cultural heritage', 'Wildlife', 'Beaches'],
        specialRequirements: 'Window seats preferred on Kandy-Ella scenic train.',
      },
    });

    if (kandyId && ellaId) {
      await prisma.travelRequestDestination.createMany({
        data: [
          { travelRequestId: tr.id, destinationId: kandyId, priorityOrder: 1 },
          { travelRequestId: tr.id, destinationId: ellaId, priorityOrder: 2 },
        ],
      });
    }

    const itinerary = await prisma.itinerary.create({
      data: {
        travelRequestId: tr.id,
        createdById: managerId,
        title: '5-Day Hill Country & Cultural Discovery',
        shareToken: 'sample-hill-country-discovery',
        startDate: new Date('2027-01-10'),
        endDate: new Date('2027-01-15'),
        totalDays: 5,
        estimatedDistanceKm: 540,
        tourGuideName: 'Ruwan Bandara (Chauffeur Guide)',
        status: 'APPROVED',
        days: {
          create: [
            {
              dayNumber: 1,
              title: 'Airport Arrival to Kandy Cultural Capital',
              destinationId: kandyId ?? null,
              accommodationName: 'Earl’s Regency Kandy',
              estimatedDriveHours: 3.5,
              estimatedDistanceKm: 115,
              activities: {
                create: [
                  { title: 'CMB Airport VIP Meet & Greet', startTime: '09:00', durationMinutes: 45, sortOrder: 1 },
                  { title: 'Temple of the Sacred Tooth Relic Evening Puja', startTime: '17:30', durationMinutes: 90, sortOrder: 2 },
                ],
              },
            },
            {
              dayNumber: 2,
              title: 'Kandy to Ella via Tea Plantations',
              destinationId: ellaId ?? null,
              accommodationName: '98 Acres Resort & Spa',
              estimatedDriveHours: 4.5,
              estimatedDistanceKm: 140,
              activities: {
                create: [
                  { title: 'Ceylon Tea Estate Tasting Tour', startTime: '10:00', durationMinutes: 90, sortOrder: 1 },
                  { title: 'Nine Arch Bridge Sunset Walk', startTime: '16:30', durationMinutes: 75, sortOrder: 2 },
                ],
              },
            },
          ],
        },
      },
    });

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber: 'QT-2026-0001',
        travelRequestId: tr.id,
        createdById: managerId,
        version: 1,
        status: 'ACCEPTED',
        currencyCode: 'USD',
        exchangeRateToLkr: 300,
        subtotalAmount: 1450,
        discountAmount: 50,
        taxAmount: 0,
        totalAmount: 1400,
        totalAmountLkr: 420000,
        sentAt: new Date(),
        respondedAt: new Date(),
        items: {
          create: [
            { category: 'VEHICLE', title: 'Private SUV (5 Days + Fuel & Tolls)', quantity: 5, unitPrice: 95, totalPrice: 475, sortOrder: 1 },
            { category: 'DRIVER', title: 'Certified English-Speaking Chauffeur Guide', quantity: 5, unitPrice: 35, totalPrice: 175, sortOrder: 2 },
            { category: 'ACCOMMODATION', title: '4-Star Boutique Hotels (4 Nights HB)', quantity: 4, unitPrice: 180, totalPrice: 720, sortOrder: 3 },
            { category: 'ACTIVITY', title: 'Cultural & Tea Estate Experiences', quantity: 1, unitPrice: 80, totalPrice: 80, sortOrder: 4 },
          ],
        },
      },
    });

    const suv = await prisma.vehicle.findUnique({ where: { registrationNumber: 'WP-SUV-7734' } });
    const booking = await prisma.booking.create({
      data: {
        bookingReference: 'BK-2026-0001',
        travelerId: traveler.id,
        travelRequestId: tr.id,
        quotationId: quotation.id,
        itineraryId: itinerary.id,
        status: 'CONFIRMED',
        startDate: new Date('2027-01-10T08:00:00Z'),
        endDate: new Date('2027-01-15T18:00:00Z'),
        pickupLocation: 'Bandaranaike International Airport (CMB)',
        dropoffLocation: 'Bandaranaike International Airport (CMB)',
        currencyCode: 'USD',
        totalAmount: 1400,
        totalAmountLkr: 420000,
        paidAmountLkr: 150000,
        statusHistory: {
          create: [
            { fromStatus: null, toStatus: 'PENDING', changedBy: 'system', notes: 'Created from approved quotation QT-2026-0001' },
            { fromStatus: 'PENDING', toStatus: 'CONFIRMED', changedBy: 'manager@triplanka.com', notes: 'Advance deposit verified' },
          ],
        },
      },
    });

    if (suv) {
      await prisma.vehicleAssignment.create({
        data: {
          vehicleId: suv.id,
          bookingId: booking.id,
          startDate: booking.startDate,
          endDate: booking.endDate,
          status: 'ASSIGNED',
        },
      });
    }

    await prisma.driverAssignment.create({
      data: {
        driverId: driver1.id,
        bookingId: booking.id,
        startDate: booking.startDate,
        endDate: booking.endDate,
        status: 'ASSIGNED',
        pickupLocation: 'CMB Arrival Gate - Flight UL 504',
      },
    });

    await prisma.payment.create({
      data: {
        receiptNumber: 'RCPT-2026-0001',
        bookingId: booking.id,
        recordedById: userMap.get('finance@triplanka.com')!,
        paymentType: 'ADVANCE',
        paymentMethod: 'BANK_TRANSFER',
        status: 'COMPLETED',
        amount: 500,
        currencyCode: 'USD',
        exchangeRateToLkr: 300,
        amountLkr: 150000,
        referenceNo: 'WIRE-UK-99102',
        notes: 'Initial 35% trip deposit',
      },
    });
  }

  console.log('TripLanka database seeded successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
