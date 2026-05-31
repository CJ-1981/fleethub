import { test as base, expect, Page, BrowserContext } from '@playwright/test';

export type UserRole = 'admin' | 'member';

const CREDENTIALS: Record<UserRole, { username: string; password: string }> = {
  admin: { username: 'admin', password: 'admin123' },
  member: { username: 'john', password: 'john123' },
};

/**
 * Authenticate via the NextAuth API directly using page.request.
 * This shares the browser context, so cookies are automatically available.
 */
export async function authenticateViaAPI(page: Page, role: UserRole) {
  const creds = CREDENTIALS[role];

  // Step 1: Get CSRF token
  const csrfResp = await page.request.get('/api/auth/csrf');
  const { csrfToken } = await csrfResp.json();

  // Step 2: POST credentials to the callback endpoint
  await page.request.post('/api/auth/callback/credentials', {
    form: {
      username: creds.username,
      password: creds.password,
      csrfToken,
    },
  });

  // Session cookie is now set in the browser context automatically
  // Verify by checking the session endpoint
  const sessionResp = await page.request.get('/api/auth/session');
  const session = await sessionResp.json();
  if (!session.user) {
    throw new Error(`Login failed for ${role}: no session user`);
  }
}

/**
 * Perform login via API, then navigate to the app.
 */
async function loginAsRole(page: Page, role: UserRole) {
  await authenticateViaAPI(page, role);

  // Navigate to the main page (already authenticated via cookies)
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  // Verify we're on the main page and the header is visible
  await expect(page, `Page should load dashboard for ${role}`).toHaveURL('/', { timeout: 10_000 });
  await expect(page.locator('header')).toBeVisible({ timeout: 10_000 });
}

/**
 * Extended test fixture with role-based login helpers.
 */
export const test = base.extend<{ loginAs: (role?: UserRole) => Promise<void> }>({
  loginAs: async ({ page }, use) => {
    const loginFn = async (role: UserRole = 'admin') => {
      await loginAsRole(page, role);
    };
    await use(loginFn);
  },
});

export { expect, CREDENTIALS };
