import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

const GRAPH_API = 'https://graph.microsoft.com/v1.0';

export async function POST() {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Not authenticated with Microsoft. Please sign in with Microsoft SSO.' }, { status: 401 });
  }

  try {
    const folderName = process.env.ONEDRIVE_FOLDER || 'FleetHub';
    const fileName = process.env.ONEDRIVE_FILENAME || 'fleet-data.json';

    // Download file content from OneDrive
    const downloadRes = await fetch(
      `${GRAPH_API}/me/drive/root:/${folderName}/${fileName}:/content`,
      { headers: { Authorization: `Bearer ${session.accessToken}` } }
    );

    if (!downloadRes.ok) {
      return NextResponse.json(
        { error: `File not found in OneDrive/${folderName}/${fileName}. Push data first.` },
        { status: 404 }
      );
    }

    const fleetData = await downloadRes.json();

    if (!fleetData?.vehicles || !fleetData?.bookings) {
      return NextResponse.json({ error: 'Invalid fleet data format in OneDrive file.' }, { status: 400 });
    }

    // Import vehicles
    for (const vehicle of fleetData.vehicles) {
      await db.vehicle.upsert({
        where: { id: vehicle.id },
        update: {
          name: vehicle.name,
          type: vehicle.type,
          licensePlate: vehicle.licensePlate || null,
          status: vehicle.status,
          notes: vehicle.notes || null,
          sortOrder: vehicle.sortOrder || 0,
        },
        create: {
          id: vehicle.id,
          name: vehicle.name,
          type: vehicle.type,
          licensePlate: vehicle.licensePlate || null,
          status: vehicle.status,
          notes: vehicle.notes || null,
          sortOrder: vehicle.sortOrder || 0,
        },
      });
    }

    // Import bookings
    for (const booking of fleetData.bookings) {
      await db.booking.upsert({
        where: { id: booking.id },
        update: {
          vehicleId: booking.vehicleId,
          userName: booking.userName,
          purpose: booking.purpose,
          periodStart: new Date(booking.periodStart),
          periodEnd: new Date(booking.periodEnd),
          status: booking.status,
          remarks: booking.remarks || null,
          customFields: JSON.stringify(booking.customFields || {}),
          shareWith: JSON.stringify(booking.shareWith || []),
          shareNote: booking.shareNote || null,
        },
        create: {
          id: booking.id,
          vehicleId: booking.vehicleId,
          userName: booking.userName,
          purpose: booking.purpose,
          periodStart: new Date(booking.periodStart),
          periodEnd: new Date(booking.periodEnd),
          status: booking.status,
          remarks: booking.remarks || null,
          customFields: JSON.stringify(booking.customFields || {}),
          shareWith: JSON.stringify(booking.shareWith || []),
          shareNote: booking.shareNote || null,
        },
      });
    }

    // Import settings
    if (fleetData.settings) {
      for (const [key, value] of Object.entries(fleetData.settings)) {
        await db.fleetSetting.upsert({
          where: { key },
          update: { value: JSON.stringify(value) },
          create: { key, value: JSON.stringify(value) },
        });
      }
    }

    const stats = {
      vehiclesImported: fleetData.vehicles.length,
      bookingsImported: fleetData.bookings.length,
      settingsImported: Object.keys(fleetData.settings || {}).length,
      exportedAt: fleetData.exportedAt,
      exportedBy: fleetData.exportedBy,
    };

    return NextResponse.json({
      success: true,
      message: `Pulled ${stats.vehiclesImported} vehicles, ${stats.bookingsImported} bookings, ${stats.settingsImported} settings from OneDrive.`,
      ...stats,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'OneDrive pull failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
