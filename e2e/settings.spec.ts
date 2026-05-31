import { test, expect } from './helpers/auth';

test.describe('Settings', () => {
  test.describe('as admin', () => {
    test.beforeEach(async ({ page, loginAs }) => {
      await loginAs('admin');
      await page.click('nav button:has-text("Settings")');
      await expect(page.locator('h2')).toContainText('Settings');
    });

    test('should display the settings panel', async ({ page }) => {
      await expect(page.locator('h2')).toContainText('Settings');
      // Settings panel should have configuration fields
      await expect(page).toHaveURL('/');
    });

    test('can read settings via API', async ({ page, request }) => {
      const cookies = await page.context().cookies();
      const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

      const resp = await request.get('/api/settings', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const settings = await resp.json();

      // Should have all expected keys
      expect(settings).toHaveProperty('statuses');
      expect(settings).toHaveProperty('vehicleTypes');
      expect(settings).toHaveProperty('customColumns');
      expect(settings).toHaveProperty('shareMessage');

      // Should have default values
      expect(Array.isArray(settings.statuses)).toBe(true);
      expect(settings.statuses.length).toBeGreaterThan(0);
    });

    test('can update settings via API', async ({ page, request }) => {
      const cookies = await page.context().cookies();
      const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

      const newStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
      const resp = await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: { statuses: newStatuses },
      });
      expect(resp.ok()).toBeTruthy();

      // Verify the update
      const getResp = await request.get('/api/settings', {
        headers: { Cookie: cookieHeader },
      });
      const settings = await getResp.json();
      expect(settings.statuses).toEqual(newStatuses);

      // Restore default
      await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: {
          statuses: ['pending', 'confirmed', 'in-use', 'returned', 'cancelled'],
        },
      });
    });

    test('can update vehicle types', async ({ page, request }) => {
      const cookies = await page.context().cookies();
      const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

      const newTypes = ['car', 'truck', 'motorcycle'];
      const resp = await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: { vehicleTypes: newTypes },
      });
      expect(resp.ok()).toBeTruthy();

      // Verify
      const settings = await (await request.get('/api/settings', { headers: { Cookie: cookieHeader } })).json();
      expect(settings.vehicleTypes).toEqual(newTypes);

      // Restore
      await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: {
          vehicleTypes: ['sedan', 'suv', 'pickup', 'van', 'bus', 'motorcycle', 'other'],
        },
      });
    });
  });

  test.describe('as member', () => {
    test('member cannot see Settings nav item', async ({ page, loginAs }) => {
      await loginAs('member');
      const sidebar = page.locator('nav');
      await expect(sidebar).not.toContainText('Settings');
    });
  });
});
