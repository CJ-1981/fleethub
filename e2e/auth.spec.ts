import { test, expect, CREDENTIALS } from './helpers/auth';

test.describe('Authentication', () => {
  test.describe('Login Page', () => {
    test('should display the login form', async ({ page }) => {
      await page.goto('/login');

      await expect(page.locator('h1')).toContainText('FleetHub');
      await expect(page.locator('input#username')).toBeVisible();
      await expect(page.locator('input#password')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toContainText('Sign In');
    });

    test('should show error with invalid credentials', async ({ page }) => {
      // Verify that the NextAuth API rejects invalid credentials
      const csrfResp = await page.request.get('/api/auth/csrf');
      const { csrfToken } = await csrfResp.json();

      const loginResp = await page.request.post('/api/auth/callback/credentials', {
        form: {
          username: 'wronguser',
          password: 'wrongpass',
          csrfToken,
        },
      });

      // NextAuth callback returns a redirect response even for invalid creds (the error is in the URL)
      // The important thing is that no session is created
      expect([200, 302, 401]).toContain(loginResp.status());
      
      // Verify no session was created
      const sessionResp = await page.request.get('/api/auth/session');
      const session = await sessionResp.json();
      expect(session.user).toBeUndefined();

      // Also verify the UI: navigate to login, submit wrong creds, confirm we stay on login page
      await page.goto('/login');
      await page.waitForLoadState('networkidle');
      await page.fill('input#username', 'wronguser');
      await page.fill('input#password', 'wrongpass');
      await page.click('button[type="submit"]');

      // Should remain on the login page (not redirected to /)
      await page.waitForTimeout(3000);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should show error with empty fields', async ({ page }) => {
      await page.goto('/login');

      const submitBtn = page.locator('button[type="submit"]');
      await expect(submitBtn).toBeDisabled();

      await page.fill('input#username', 'a');
      await page.fill('input#password', 'a');
      await expect(submitBtn).toBeEnabled();
    });

    test('should toggle password visibility', async ({ page }) => {
      await page.goto('/login');
      const passwordInput = page.locator('input#password');
      await expect(passwordInput).toHaveAttribute('type', 'password');

      await page.click('button[aria-label="toggle password"], button:has(svg.lucide-eye)');
      await expect(passwordInput).toHaveAttribute('type', 'text');
    });
  });

  test.describe('Successful Login', () => {
    test('admin user can log in and reach the dashboard', async ({ page, loginAs }) => {
      await loginAs('admin');

      // Verify the dashboard loaded
      await expect(page.locator('header')).toContainText('FleetHub');
      await expect(page.locator('nav')).toBeVisible();
    });

    test('member user can log in and reach the dashboard', async ({ page, loginAs }) => {
      await loginAs('member');

      await expect(page.locator('header')).toContainText('FleetHub');
      // Member should NOT see Settings nav item
      await expect(page.locator('nav')).not.toContainText('Settings');
    });

    test('session persists on page reload', async ({ page, loginAs }) => {
      await loginAs('admin');

      // Reload the page
      await page.reload();

      // Should still be authenticated — not redirected to login
      await expect(page).toHaveURL('/');
      await expect(page.locator('header')).toContainText('FleetHub');
    });
  });

  test.describe('Access Control', () => {
    test('unauthenticated user is redirected to /login', async ({ page }) => {
      await page.goto('/');
      await page.waitForURL('**/login', { timeout: 10_000 });
      await expect(page).toHaveURL(/\/login/);
    });

    test('API routes return 401 without session', async ({ request }) => {
      const endpoints = [
        '/api/bookings',
        '/api/vehicles',
        '/api/settings',
        '/api/export',
      ];

      for (const endpoint of endpoints) {
        const resp = await request.get(endpoint);
        expect(resp.status()).toBe(401);
      }
    });

    test('API health endpoint is accessible without auth', async ({ request }) => {
      const resp = await request.get('/api');
      expect(resp.status()).toBe(200);
      const body = await resp.json();
      expect(body.message).toBe('Hello, world!');
    });

    test('auth providers endpoint is accessible without auth', async ({ request }) => {
      const resp = await request.get('/api/auth/providers');
      expect(resp.status()).toBe(200);
      const body = await resp.json();
      expect(body.credentials).toBe(true);
    });

    test('member cannot update settings (403)', async ({ request, page, loginAs }) => {
      await loginAs('member');

      // Get cookies from the page context
      const cookies = await page.context().cookies();
      const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

      const resp = await request.put('/api/settings', {
        headers: { Cookie: cookieHeader },
        data: { statuses: ['a', 'b'] },
      });
      expect(resp.status()).toBe(403);
      expect(await resp.json()).toHaveProperty('error', 'Admin only');
    });
  });

  test.describe('Logout', () => {
    test('user can sign out and gets redirected to login', async ({ page, loginAs }) => {
      await loginAs('admin');

      // Click the user dropdown menu
      await page.click('[data-slot="dropdown-menu-trigger"], button:has-text("admin")');

      // Click Sign Out
      const signOutItem = page.getByText('Sign Out');
      await expect(signOutItem).toBeVisible();
      await signOutItem.click();

      // Should be redirected to /login
      await page.waitForURL('**/login', { timeout: 10_000 });
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
