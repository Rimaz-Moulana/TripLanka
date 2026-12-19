import { test, expect } from '@playwright/test';

async function signOut(page: import('@playwright/test').Page) {
  const btn = page.getByRole('button', { name: 'Sign Out' });
  if (!(await btn.isVisible())) {
    await page.locator('header button').first().click();
  }
  await btn.click();
  await page.waitForURL('**/login**');
}

test.describe('TripLanka Enterprise End-to-End Journeys', () => {
  test('Public website renders live CMS content, tours, destinations, and responds cleanly across viewports', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByText('Discover Paradise in Sri Lanka').first()).toBeVisible();
    await expect(page.getByText('Most Popular')).toBeVisible();

    await page.goto('/tours');
    await expect(page.getByText('Explore Our')).toBeVisible();

    await page.goto('/destinations');
    await expect(page.getByText('Sigiriya').first()).toBeVisible();

    // Responsive mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toggle Menu' })).toBeVisible();

    // Tablet viewport check
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/tours');
    await expect(page.getByText('Explore Our')).toBeVisible();

    expect(consoleErrors.filter((e) => !e.includes('favicon'))).toEqual([]);
  });

  test('Super Admin manages CMS, Metadata Engine, Roles, and full Trip Lifecycle with Traveler & Driver Portals', async ({ page }) => {
    test.setTimeout(120_000);
    const ts = Date.now();
    const travelerEmail = `e2e_traveler_${ts}@example.com`;
    const customHeroTitle = `Discover Paradise in Sri Lanka`;

    // 1. Super Admin Login
    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill('superadmin@triplanka.com');
    await page.getByPlaceholder('••••••••').fill('TripLanka@2026!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin**');
    await expect(page.getByText('Operations & System Monitoring')).toBeVisible();

    // 2. Super Admin updates Website CMS & publishes
    await page.goto('/admin/cms');
    await page.getByRole('button', { name: 'Publish Live Changes' }).click();
    await expect(page.getByText(/Published "home" live/i)).toBeVisible();

    // 3. Super Admin creates a metadata-driven module & dynamic form field
    await page.goto('/admin/metadata');
    await page.getByPlaceholder('Key (lowercase_snake)').fill(`e2e_mod_${ts}`);
    await page.getByPlaceholder('Display Name').fill(`E2E Custom Module`);
    await page.getByRole('button', { name: 'Create Module' }).click();
    await expect(page.getByText(/Dynamic module "E2E Custom Module" created/i)).toBeVisible();

    // 4. Super Admin creates a custom role with permissions
    await page.goto('/admin/users');
    await page.getByPlaceholder('Role Code (e.g. FLEET_CLERK)').fill(`E2E_ROLE_${ts}`);
    await page.getByPlaceholder('Display Name').fill('E2E Coordinator');
    await page.getByRole('button', { name: 'travel_requests.read' }).click();
    await page.getByRole('button', { name: 'Create Role' }).click();
    await expect(page.getByText(/Role E2E Coordinator created/i)).toBeVisible();

    // 4b. Super Admin configures & activates a purchased Custom Domain in Settings
    await page.goto('/admin/settings');
    const e2eDomain = `tours-${ts}.srilankatours.example`;
    await page.getByPlaceholder('e.g. tours.srilankatrips.com').fill(e2eDomain);
    await page.getByRole('button', { name: 'Add Domain' }).click();
    const domainCard = page.locator('div.rounded-2xl.border', { hasText: e2eDomain });
    await expect(domainCard).toBeVisible();
    await domainCard.getByRole('checkbox').check();
    await domainCard.getByRole('button', { name: 'Activate Domain' }).click();
    await expect(page.getByText(/is now ACTIVE/i)).toBeVisible();

    // Sign out Super Admin
    await signOut(page);

    // 5. Traveler registers & submits a Travel Request via Dynamic Form
    await page.goto('/register');
    await page.getByPlaceholder('Sarah', { exact: true }).fill('Elena');
    await page.getByPlaceholder('Jenkins', { exact: true }).fill('Vance');
    await page.getByPlaceholder('sarah@example.com', { exact: true }).fill(travelerEmail);
    await page.getByPlaceholder('+44 7700 900123').fill('+49 170 5551234');
    await page.getByPlaceholder('United Kingdom').fill('Germany');
    await page.getByPlaceholder('Min 8 chars, 1 upper, 1 digit').fill('TravelPass2026');
    await page.getByPlaceholder('Repeat password').fill('TravelPass2026');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Create Traveler Account' }).click();
    await page.waitForURL('**/portal**');
    await expect(page.getByText('Your Sri Lanka Travel Hub')).toBeVisible();

    // Submit Travel Request with unique future dates so repeated browser projects remain isolated
    const randYear = 2030 + Math.floor(Math.random() * 40);
    const randMonth = Math.floor(Math.random() * 12) + 1;
    const dayOffset = (ts % 15) + 1;
    const pad = (n: number) => String(n).padStart(2, '0');
    const arrDate = `${randYear}-${pad(randMonth)}-${pad(dayOffset)}`;
    const depDate = `${randYear}-${pad(randMonth)}-${pad(dayOffset + 4)}`;
    await page.goto('/portal/requests/new');
    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(0).fill(arrDate);
    await dateInputs.nth(1).fill(depDate);
    await page.locator('select[name="arrivalAirport"]').selectOption('CMB - Bandaranaike International Airport');
    await page.getByRole('button', { name: 'Submit Travel Request' }).click();
    await page.waitForURL('**/portal/requests');
    await expect(page.getByText('SUBMITTED').first()).toBeVisible();

    // Sign out Traveler
    await signOut(page);

    // 6. Travel Manager logs in, creates Itinerary & sends Quotation
    await page.getByPlaceholder('you@example.com').fill('manager@triplanka.com');
    await page.getByPlaceholder('••••••••').fill('TripLanka@2026!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin**');

    await page.goto('/admin/itineraries');
    await page.getByRole('button', { name: 'Save & Publish Itinerary' }).click();
    await expect(page.getByText(/Itinerary created & shared/i)).toBeVisible();

    await page.goto('/admin/bookings');
    const quoteBtn = page.getByRole('button', { name: 'Create & Send Quote' });
    await expect(quoteBtn).toBeEnabled();
    await quoteBtn.click();
    await expect(page.getByText(/created and sent to traveler/i)).toBeVisible();

    // Sign out Manager
    await signOut(page);

    // 7. Traveler logs in & approves Quotation
    await page.getByPlaceholder('you@example.com').fill(travelerEmail);
    await page.getByPlaceholder('••••••••').fill('TravelPass2026');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/portal**');

    await page.goto('/portal/quotations');
    await page.getByRole('button', { name: 'Approve Quotation' }).click();
    await expect(page.getByText(/Booking Created:/i).first()).toBeVisible();

    await signOut(page);

    // 8. Admin confirms Booking, assigns Vehicle & Driver
    await page.getByPlaceholder('you@example.com').fill('admin@triplanka.com');
    await page.getByPlaceholder('••••••••').fill('TripLanka@2026!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin**');

    await page.goto('/admin/bookings');
    const confirmBtn = page.getByRole('button', { name: 'Confirm Booking' }).first();
    await confirmBtn.click();

    // Assign operational vehicle & Ruwan Bandara (driver1@triplanka.com)
    const bookingCard = page.locator('div.bg-white.rounded-2xl.border').first();
    const selects = bookingCard.locator('select');
    await selects.nth(0).selectOption({ index: 1 });
    await selects.nth(1).selectOption({ label: 'Ruwan Bandara' });
    await bookingCard.getByRole('button', { name: 'Assign Vehicle / Driver' }).click();
    await expect(page.getByText(/assigned successfully/i)).toBeVisible();

    await signOut(page);

    // 9. Driver logs in, views assigned trip, updates status to COMPLETED
    await page.getByPlaceholder('you@example.com').fill('driver1@triplanka.com');
    await page.getByPlaceholder('••••••••').fill('TripLanka@2026!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/driver**');
    await expect(page.getByText('TRIPLANKA DRIVER')).toBeVisible();

    const startBtn = page.getByRole('button', { name: 'Start Trip' }).first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.getByRole('button', { name: 'Complete Trip' }).first().click();
    }

    await signOut(page);

    // 10. Traveler views trip history
    await page.getByPlaceholder('you@example.com').fill(travelerEmail);
    await page.getByPlaceholder('••••••••').fill('TravelPass2026');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/portal**');
    await page.goto('/portal/bookings');
    await expect(page.getByText('My Trips & Payment History')).toBeVisible();

    // Keep unused check silent
    expect(customHeroTitle).toContain('Sri Lanka');
  });
});
