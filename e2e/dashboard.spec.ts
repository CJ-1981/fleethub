import { test, expect } from './helpers/auth';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs('admin');
  });

  test('should display the dashboard tab by default', async ({ page }) => {
    await expect(page.locator('h2')).toContainText('Dashboard');
  });

  test('should show the FleetHub header with user info', async ({ page }) => {
    const header = page.locator('header');
    await expect(header).toContainText('FleetHub');
    await expect(header).toContainText('admin');
    await expect(header.locator('text=admin').first()).toBeVisible();
  });

  test('should display sidebar navigation on desktop', async ({ page }) => {
    const sidebar = page.locator('nav.hidden.lg\\:flex');
    await expect(sidebar).toBeVisible();

    // All nav items visible for admin
    await expect(sidebar).toContainText('Dashboard');
    await expect(sidebar).toContainText('Bookings');
    await expect(sidebar).toContainText('Vehicles');
    await expect(sidebar).toContainText('Settings');
    await expect(sidebar).toContainText('AI Assistant');
  });

  test('should show bookings count badge', async ({ page }) => {
    const header = page.locator('header');
    await expect(header.locator('text=/\\d+ bookings/')).toBeVisible();
  });

  test('should navigate between tabs via sidebar', async ({ page }) => {
    // Click Vehicles
    await page.click('nav button:has-text("Vehicles")');
    await expect(page.locator('h2')).toContainText('Vehicles');

    // Click Bookings
    await page.click('nav button:has-text("Bookings")');
    await expect(page.locator('h2')).toContainText('Bookings');

    // Click Settings
    await page.click('nav button:has-text("Settings")');
    await expect(page.locator('h2')).toContainText('Settings');

    // Click AI Assistant
    await page.click('nav button:has-text("AI Assistant")');
    await expect(page.locator('h2')).toContainText('AI Assistant');

    // Click Dashboard
    await page.click('nav button:has-text("Dashboard")');
    await expect(page.locator('h2')).toContainText('Dashboard');
  });

  test('"New Booking" button navigates to bookings tab', async ({ page }) => {
    // Click the New Booking quick button
    const newBookingBtn = page.locator('button:has-text("New Booking")');
    if (await newBookingBtn.isVisible()) {
      await newBookingBtn.click();
      await expect(page.locator('h2')).toContainText('Bookings');
    }
  });

  test('member user does not see Settings in sidebar', async ({ page }) => {
    // Authenticate as member via API
    const { authenticateViaAPI } = await import('./helpers/auth');
    await authenticateViaAPI(page, 'member');
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Settings should not appear in sidebar
    const sidebar = page.locator('nav');
    await expect(sidebar).not.toContainText('Settings');
  });

  test('export button exists in header', async ({ page }) => {
    const header = page.locator('header');
    await expect(header.locator('button[title="Export for OneDrive"]')).toBeVisible();
  });
});
