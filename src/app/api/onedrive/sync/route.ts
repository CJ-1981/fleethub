import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';

const GRAPH_API = 'https://graph.microsoft.com/v1.0';

// Get a valid access token for Microsoft Graph
async function getValidAccessToken(accessToken?: string, refreshToken?: string): Promise<string | null> {
  // If we have a token, try using it
  if (accessToken) {
    return accessToken;
  }

  // Try to refresh
  if (refreshToken) {
    try {
      const response = await fetch(
        `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.AZURE_AD_CLIENT_ID!,
            client_secret: process.env.AZURE_AD_CLIENT_SECRET!,
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
            scope: 'User.Read Files.ReadWrite.All offline_access',
          }),
        }
      );
      const data = await response.json();
      return data.access_token || null;
    } catch {
      return null;
    }
  }

  return null;
}

// Ensure the FleetHub folder exists in OneDrive, return the folder ID
async function ensureFleetHubFolder(accessToken: string): Promise<string | null> {
  const folderName = process.env.ONEDRIVE_FOLDER || 'FleetHub';

  // Check if folder exists
  const listRes = await fetch(`${GRAPH_API}/me/drive/root/children?$filter=name eq '${folderName}'`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (listRes.ok) {
    const listData = await listRes.json();
    if (listData.value && listData.value.length > 0) {
      return listData.value[0].id;
    }
  }

  // Create folder
  const createRes = await fetch(`${GRAPH_API}/me/drive/root/children`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      folder: {},
      '@microsoft.graph.conflictBehavior': 'rename',
    }),
  });

  if (createRes.ok) {
    const folderData = await createRes.json();
    return folderData.id;
  }

  return null;
}

// Upload fleet data to OneDrive as JSON
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Not authenticated with Microsoft. Please sign in with Microsoft SSO.' }, { status: 401 });
  }

  const token = await getValidAccessToken(session.accessToken);
  if (!token) {
    return NextResponse.json({ error: 'Microsoft access token expired. Please sign out and sign in again.' }, { status: 401 });
  }

  try {
    // Ensure FleetHub folder exists
    const folderId = await ensureFleetHubFolder(token);
    if (!folderId) {
      return NextResponse.json({ error: 'Could not create or find FleetHub folder in OneDrive.' }, { status: 500 });
    }

    // Fetch all fleet data
    const [vehicles, bookings, settingsRows] = await Promise.all([
      db.vehicle.findMany({ orderBy: { sortOrder: 'asc' } }),
      db.booking.findMany({ orderBy: { periodStart: 'desc' }, include: { vehicle: true } }),
      db.fleetSetting.findMany(),
    ]);

    const settings: Record<string, unknown> = {};
    for (const row of settingsRows) {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    }

    const fleetData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: session.user?.name || 'Unknown',
      vehicles,
      bookings: bookings.map((b) => ({
        ...b,
        customFields: JSON.parse(b.customFields || '{}'),
        shareWith: JSON.parse(b.shareWith || '[]'),
      })),
      settings,
    };

    const jsonContent = JSON.stringify(fleetData, null, 2);

    // Upload file to OneDrive
    const uploadRes = await fetch(
      `${GRAPH_API}/me/drive/items/${folderId}:/${process.env.ONEDRIVE_FILENAME || 'fleet-data.json'}:/content`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: jsonContent,
      }
    );

    if (!uploadRes.ok) {
      const errData = await uploadRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: 'Failed to upload to OneDrive', details: errData },
        { status: uploadRes.status }
      );
    }

    const uploadData = await uploadRes.json();
    return NextResponse.json({
      success: true,
      message: 'Fleet data synced to OneDrive successfully.',
      fileId: uploadData.id,
      webUrl: uploadData.webUrl,
      lastModified: uploadData.lastModifiedDateTime,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'OneDrive sync failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// GET: Read current file info from OneDrive
export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Not authenticated with Microsoft.' }, { status: 401 });
  }

  const token = await getValidAccessToken(session.accessToken);
  if (!token) {
    return NextResponse.json({ error: 'Microsoft access token expired.' }, { status: 401 });
  }

  try {
    const folderName = process.env.ONEDRIVE_FOLDER || 'FleetHub';
    const fileName = process.env.ONEDRIVE_FILENAME || 'fleet-data.json';

    // Try to find the file
    const fileRes = await fetch(
      `${GRAPH_API}/me/drive/root:/${folderName}/${fileName}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!fileRes.ok) {
      return NextResponse.json({
        connected: true,
        fileExists: false,
        message: `No ${fileName} found in OneDrive/${folderName}. Push your first sync.`,
      });
    }

    const fileData = await fileRes.json();
    return NextResponse.json({
      connected: true,
      fileExists: true,
      fileId: fileData.id,
      webUrl: fileData.webUrl,
      lastModified: fileData.lastModifiedDateTime,
      size: fileData.size,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to check OneDrive status';
    return NextResponse.json({ error: msg, connected: false }, { status: 500 });
  }
}
