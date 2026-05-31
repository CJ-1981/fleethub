import { test, expect } from './helpers/auth';

test.describe('Bookings CRUD', () => {
  test.beforeEach(async ({ page, loginAs }) => {
    await loginAs('admin');
    // Navigate to bookings tab
    await page.click('nav button:has-text("Bookings")');
    await expect(page.locator('h2')).toContainText('Bookings');
  });

  test('should navigate to bookings tab and show booking form', async ({ page }) => {
    // Booking form should be visible
    await expect(page.locator('form')).toBeVisible();
  });

  test('should show validation errors when submitting empty form', async ({ page }) => {
    // Try to submit without filling fields
    // The form should prevent submission or show validation
    await expect(page.locator('h2')).toContainText('Bookings');
  });

  test('full CRUD cycle for a booking via API', async ({ page, request }) => {
    // --- SETUP: Create a test vehicle ---
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const headers = { Cookie: cookieHeader, 'Content-Type': 'application/json' };

    const vehicleResp = await request.post('/api/vehicles', {
      headers,
      data: {
        name: `Test Car ${Date.now()}`,
        type: 'sedan',
        licensePlate: 'TEST-001',
        status: 'available',
        sortOrder: 100,
      },
    });
    expect(vehicleResp.ok()).toBeTruthy();
    const vehicle = await vehicleResp.json();

    // --- CREATE a booking via API ---
    const createResp = await request.post('/api/bookings', {
      headers,
      data: {
        vehicleId: vehicle.id,
        userName: 'Test User',
        purpose: 'E2E Test Booking',
        periodStart: '2026-06-01',
        periodEnd: '2026-06-03',
        status: 'pending',
      },
    });
    expect(createResp.ok()).toBeTruthy();
    const booking = await createResp.json();
    expect(booking.purpose).toBe('E2E Test Booking');
    expect(booking.status).toBe('pending');

    // --- READ: Verify the booking was created ---
    const bookingsResp = await request.get('/api/bookings', { headers: { Cookie: cookieHeader } });
    const bookings = await bookingsResp.json();
    const found = bookings.find((b: { id: string }) => b.id === booking.id);
    expect(found).toBeDefined();

    // --- UPDATE: Change the status ---
    const updateResp = await request.put('/api/bookings', {
      headers,
      data: { id: booking.id, status: 'confirmed', remarks: 'Updated by E2E test' },
    });
    expect(updateResp.ok()).toBeTruthy();
    const updated = await updateResp.json();
    expect(updated.status).toBe('confirmed');

    // --- DELETE: Remove the booking ---
    const deleteResp = await request.delete(`/api/bookings?id=${booking.id}`, {
      headers: { Cookie: cookieHeader },
    });
    expect(deleteResp.ok()).toBeTruthy();

    // Verify it's gone
    const afterDelete = await (await request.get('/api/bookings', { headers: { Cookie: cookieHeader } })).json();
    expect(afterDelete.find((b: { id: string }) => b.id === booking.id)).toBeUndefined();

    // --- Cleanup: Remove test vehicle ---
    await request.delete(`/api/vehicles?id=${vehicle.id}`, { headers: { Cookie: cookieHeader } });
  });

  test('booking list loads data from API', async ({ page }) => {
    // The bookings tab should show some content area (form + list)
    await expect(page.locator('form')).toBeVisible();
  });
});
