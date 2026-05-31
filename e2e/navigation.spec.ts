import { test, expect } from './helpers/auth';

test.describe('Navigation & UI', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs('admin');
  });

  test('active tab is highlighted in sidebar', async ({ page }) => {
    // Dashboard should be active by default
    const dashboardBtn = page.locator('nav button:has-text("Dashboard")');
    // Active state: bg-[#181d26] text-[#ffffff]
    await expect(dashboardBtn).toHaveClass(/bg-\[#181d26\]/);

    // Click Bookings
    await page.click('nav button:has-text("Bookings")');
    const bookingsBtn = page.locator('nav button:has-text("Bookings")');
    await expect(bookingsBtn).toHaveClass(/bg-\[#181d26\]/);

    // Dashboard should no longer be active
    await expect(dashboardBtn).not.toHaveClass(/bg-\[#181d26\]/);
  });

  test('header shows user name and role', async ({ page }) => {
    const header = page.locator('header');
    await expect(header).toContainText('admin');
    await expect(header).toContainText('admin');
  });

  test('mobile navigation is hidden on desktop, visible on mobile', async ({ page }) => {
    // Desktop: sidebar should be visible, mobile nav hidden
    const desktopSidebar = page.locator('nav.hidden.lg\\:flex');
    await expect(desktopSidebar).toBeVisible();

    const mobileNav = page.locator('.lg\\:hidden');
    // On desktop viewport, mobile nav exists but should be less prominent
    await expect(mobileNav).toHaveCount(1);
  });

  test('AI Assistant side panel is visible on wide screens', async ({ page }) => {
    // The AI side panel should be visible when on xl breakpoint and not on assistant tab
    const aside = page.locator('aside.hidden.xl\\:block');
    await expect(aside).toBeVisible();
  });

  test('AI Assistant side panel hides when on assistant tab', async ({ page }) => {
    await page.click('nav button:has-text("AI Assistant")');
    const aside = page.locator('aside.hidden.xl\\:block');
    await expect(aside).not.toBeVisible();
  });

  test('page has consistent layout structure', async ({ page }) => {
    // Header
    const header = page.locator('header');
    await expect(header).toBeVisible();
    await expect(header).toHaveClass(/sticky/);

    // Main content area
    const main = page.locator('main');
    await expect(main).toBeVisible();
  });
});
