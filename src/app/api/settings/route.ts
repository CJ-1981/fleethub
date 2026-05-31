import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, isAdmin } from '@/lib/auth';
import { DEFAULT_SETTINGS } from '@/lib/types';

export async function GET() {
  const { response } = await requireAuth();
  if (response) return response;
  const rows = await db.fleetSetting.findMany();
  const settings = { ...DEFAULT_SETTINGS };

  for (const row of rows) {
    try {
      (settings as Record<string, unknown>)[row.key] = JSON.parse(row.value);
    } catch {
      (settings as Record<string, unknown>)[row.key] = row.value;
    }
  }

  return NextResponse.json(settings);
}

export async function PUT(req: NextRequest) {
  const { session, response } = await requireAuth();
  if (response) return response;
  if (!isAdmin(session)) return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  const body = await req.json();

  for (const [key, value] of Object.entries(body)) {
    await db.fleetSetting.upsert({
      where: { key },
      update: { value: JSON.stringify(value) },
      create: { key, value: JSON.stringify(value) },
    });
  }

  return NextResponse.json({ success: true });
}
