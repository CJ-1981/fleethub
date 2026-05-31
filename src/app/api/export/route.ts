import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const { response } = await requireAuth();
  if (response) return response;
  const bookings = await db.booking.findMany({
    orderBy: { periodStart: 'desc' },
    include: { vehicle: true },
  });

  const vehicles = await db.vehicle.findMany({
    orderBy: { sortOrder: 'asc' },
  });

  const exportData = {
    exportedAt: new Date().toISOString(),
    vehicles,
    bookings: bookings.map((b) => ({
      ...b,
      customFields: JSON.parse(b.customFields || '{}'),
      shareWith: JSON.parse(b.shareWith || '[]'),
    })),
  };

  return NextResponse.json(exportData);
}
