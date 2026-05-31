import { NextResponse } from 'next/server';

export async function GET() {
  const azureEnabled = !!(
    process.env.AZURE_AD_CLIENT_ID &&
    process.env.AZURE_AD_CLIENT_SECRET &&
    process.env.AZURE_AD_TENANT_ID
  );

  return NextResponse.json({
    credentials: true,
    azureAd: azureEnabled,
  });
}
