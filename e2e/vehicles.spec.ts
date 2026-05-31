import { test, expect } from './helpers/auth';

test.describe('Vehicles CRUD', () => {
  test.beforeEach(async ({ page, loginAs }) => {
    await loginAs('admin');
    // Navigate to vehicles tab
    await page.click('nav button:has-text("Vehicles")');
    await expect(page.locator('h2')).toContainText('Vehicles');
  });

  test('should display the vehicle manager', async ({ page }) => {
    // The vehicles tab should show the vehicle manager component
    await expect(page.locator('h2')).toContainText('Vehicles');
  });

  test('full CRUD cycle for a vehicle', async ({ page, request }) => {
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const headers = {
      Cookie: cookieHeader,
      'Content-Type': 'application/json',
    };

    const vehicleName = `E2E Vehicle ${Date.now()}`;

    // --- CREATE ---
    const createResp = await request.post('/api/vehicles', {
      headers,
      data: {
        name: vehicleName,
        type: 'suv',
        licensePlate: 'E2E-TEST',
        status: 'available',
        sortOrder: 999,
        notes: 'Created by E2E test',
      },
    });
    expect(createResp.status()).toBe(200);
    const vehicle = await createResp.json();
    expect(vehicle.name).toBe(vehicleName);
    expect(vehicle.type).toBe('suv');
    expect(vehicle.licensePlate).toBe('E2E-TEST');

    // --- READ: Verify it appears in the list ---
    await page.reload();
    await page.click('nav button:has-text("Vehicles")');
    await expect(page.locator('h2')).toContainText('Vehicles');

    // The vehicle name should be visible somewhere on the page
    const pageContent = await page.content();
    expect(pageContent).toContain(vehicleName);

    // --- UPDATE ---
    const updateResp = await request.put('/api/vehicles', {
      headers,
      data: {
        id: vehicle.id,
        name: `${vehicleName} (Updated)`,
        status: 'maintenance',
        notes: 'Updated by E2E test',
      },
    });
    expect(updateResp.ok()).toBeTruthy();
    const updated = await updateResp.json();
    expect(updated.name).toBe(`${vehicleName} (Updated)`);
    expect(updated.status).toBe('maintenance');

    // --- DELETE ---
    const deleteResp = await request.delete(`/api/vehicles?id=${vehicle.id}`, {
      headers: { Cookie: cookieHeader },
    });
    expect(deleteResp.ok()).toBeTruthy();

    // Verify deletion
    const afterDelete = await request.get('/api/vehicles', {
      headers: { Cookie: cookieHeader },
    });
    const vehicles = await afterDelete.json();
    expect(vehicles.find((v: { id: string }) => v.id === vehicle.id)).toBeUndefined();
  });

  test('deleting a vehicle also deletes associated bookings', async ({ page, request }) => {
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const headers = {
      Cookie: cookieHeader,
      'Content-Type': 'application/json',
    };

    // Create a vehicle
    const vehicleName = `Cascade Vehicle ${Date.now()}`;
    const vResp = await request.post('/api/vehicles', {
      headers,
      data: {
        name: vehicleName,
        type: 'sedan',
        status: 'available',
        sortOrder: 998,
      },
    });
    const vehicle = await vResp.json();

    // Create a booking linked to this vehicle
    const bResp = await request.post('/api/bookings', {
      headers,
      data: {
        vehicleId: vehicle.id,
        userName: 'Cascade Tester',
        purpose: 'Testing cascade delete',
        periodStart: '2026-06-01',
        periodEnd: '2026-06-02',
        status: 'pending',
      },
    });
    const booking = await bResp.json();
    expect(booking.vehicleId).toBe(vehicle.id);

    // Delete the vehicle (should cascade to bookings)
    const delResp = await request.delete(`/api/vehicles?id=${vehicle.id}`, {
      headers: { Cookie: cookieHeader },
    });
    expect(delResp.ok()).toBeTruthy();

    // Verify both vehicle and booking are gone
    const vehicles = await (await request.get('/api/vehicles', { headers: { Cookie: cookieHeader } })).json();
    const bookings = await (await request.get('/api/bookings', { headers: { Cookie: cookieHeader } })).json();
    expect(vehicles.find((v: { id: string }) => v.id === vehicle.id)).toBeUndefined();
    expect(bookings.find((b: { id: string }) => b.id === booking.id)).toBeUndefined();
  });

  test('API rejects create without auth', async ({ request }) => {
    const resp = await request.post('/api/vehicles', {
      headers: { 'Content-Type': 'application/json' },
      data: { name: 'No auth', type: 'sedan', sortOrder: 0 },
    });
    expect(resp.status()).toBe(401);
  });

  test('API rejects delete without id parameter', async ({ page, request }) => {
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

    const resp = await request.delete('/api/vehicles', {
      headers: { Cookie: cookieHeader },
    });
    expect(resp.status()).toBe(400);
  });
});
