import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const { response } = await requireAuth();
  if (response) return response;
  const vehicles = await db.vehicle.findMany({ orderBy: { sortOrder: 'asc' } });
  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const body = await req.json();
  const vehicle = await db.vehicle.create({ data: body });
  return NextResponse.json(vehicle);
}

export async function PUT(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const body = await req.json();
  const { id, ...data } = body;
  const vehicle = await db.vehicle.update({ where: { id }, data });
  return NextResponse.json(vehicle);
}

export async function DELETE(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await db.booking.deleteMany({ where: { vehicleId: id } });
  await db.vehicle.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
