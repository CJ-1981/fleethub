import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const { session, response } = await requireAuth();
  if (response) return response;
  const bookings = await db.booking.findMany({
    orderBy: { periodStart: 'desc' },
    include: { vehicle: true },
  });
  return NextResponse.json(bookings);
}

export async function POST(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const body = await req.json();
  const {
    vehicleId,
    userName,
    purpose,
    periodStart,
    periodEnd,
    status,
    remarks,
    customFields,
    shareWith,
    shareNote,
  } = body;

  const booking = await db.booking.create({
    data: {
      vehicleId,
      userName,
      purpose,
      periodStart: new Date(periodStart),
      periodEnd: new Date(periodEnd),
      status: status || 'pending',
      remarks: remarks || null,
      customFields: JSON.stringify(customFields || {}),
      shareWith: JSON.stringify(shareWith || []),
      shareNote: shareNote || null,
    },
    include: { vehicle: true },
  });

  return NextResponse.json(booking);
}

export async function PUT(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const body = await req.json();
  const { id, customFields, shareWith, periodStart, periodEnd, ...data } = body;

  const updateData: Record<string, unknown> = { ...data };
  if (customFields !== undefined) updateData.customFields = JSON.stringify(customFields);
  if (shareWith !== undefined) updateData.shareWith = JSON.stringify(shareWith);
  if (periodStart) updateData.periodStart = new Date(periodStart);
  if (periodEnd) updateData.periodEnd = new Date(periodEnd);

  const booking = await db.booking.update({
    where: { id },
    data: updateData,
    include: { vehicle: true },
  });
  return NextResponse.json(booking);
}

export async function DELETE(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await db.booking.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
