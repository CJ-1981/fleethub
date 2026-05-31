import { test, expect } from './helpers/auth';

test.describe('API Endpoints', () => {
  test.describe('Unauthenticated', () => {
    test('GET /api returns 200 with hello message', async ({ request }) => {
      const resp = await request.get('/api');
      expect(resp.status()).toBe(200);
      const body = await resp.json();
      expect(body.message).toBe('Hello, world!');
    });

    test('GET /api/auth/providers returns provider info', async ({ request }) => {
      const resp = await request.get('/api/auth/providers');
      expect(resp.status()).toBe(200);
      const body = await resp.json();
      expect(body).toHaveProperty('credentials', true);
      expect(body).toHaveProperty('azureAd');
    });

    test('Protected endpoints return 401 without session', async ({ request }) => {
      const protectedRoutes = [
        { method: 'get' as const, url: '/api/bookings' },
        { method: 'get' as const, url: '/api/vehicles' },
        { method: 'get' as const, url: '/api/settings' },
        { method: 'get' as const, url: '/api/export' },
        { method: 'post' as const, url: '/api/ai-chat' },
      ];

      for (const route of protectedRoutes) {
        const resp = await request[route.method](route.url);
        expect(resp.status(), `${route.method.toUpperCase()} ${route.url} should return 401`).toBe(401);
      }
    });

    test('CSRF endpoint is accessible', async ({ request }) => {
      const resp = await request.get('/api/auth/csrf');
      expect(resp.status()).toBe(200);
      const body = await resp.json();
      expect(body).toHaveProperty('csrfToken');
      expect(typeof body.csrfToken).toBe('string');
      expect(body.csrfToken.length).toBeGreaterThan(0);
    });
  });

  test.describe('Authenticated as admin', () => {
    let cookieHeader: string;

    test.beforeEach(async ({ page, loginAs }) => {
      await loginAs('admin');
      const cookies = await page.context().cookies();
      cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    });

    test('GET /api/bookings returns array', async ({ request }) => {
      const resp = await request.get('/api/bookings', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const body = await resp.json();
      expect(Array.isArray(body)).toBe(true);
    });

    test('GET /api/vehicles returns array', async ({ request }) => {
      const resp = await request.get('/api/vehicles', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const body = await resp.json();
      expect(Array.isArray(body)).toBe(true);
    });

    test('GET /api/settings returns settings object', async ({ request }) => {
      const resp = await request.get('/api/settings', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const body = await resp.json();
      expect(body).toHaveProperty('statuses');
      expect(body).toHaveProperty('vehicleTypes');
      expect(body).toHaveProperty('customColumns');
      expect(body).toHaveProperty('shareMessage');
    });

    test('GET /api/export returns export data', async ({ request }) => {
      const resp = await request.get('/api/export', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const body = await resp.json();
      expect(body).toHaveProperty('exportedAt');
      expect(body).toHaveProperty('vehicles');
      expect(body).toHaveProperty('bookings');
      expect(Array.isArray(body.vehicles)).toBe(true);
      expect(Array.isArray(body.bookings)).toBe(true);
    });

    test('PUT /api/settings with valid data returns 200', async ({ request }) => {
      const resp = await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: { shareMessage: 'Test message from E2E' },
      });
      expect(resp.ok()).toBeTruthy();

      // Restore
      await request.put('/api/settings', {
        headers: {
          Cookie: cookieHeader,
          'Content-Type': 'application/json',
        },
        data: { shareMessage: 'Hi, I would like to share this ride with you. Is that possible?' },
      });
    });

    test('session endpoint returns user info', async ({ request }) => {
      const resp = await request.get('/api/auth/session', {
        headers: { Cookie: cookieHeader },
      });
      expect(resp.ok()).toBeTruthy();
      const body = await resp.json();
      expect(body.user).toHaveProperty('name', 'admin');
      expect(body.user).toHaveProperty('role', 'admin');
    });
  });
});
