import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { NextResponse } from 'next/server';

/**
 * Check if the current request is authenticated.
 * Returns the session if valid, or null if not authenticated.
 */
export async function getAuthSession() {
  try {
    const session = await getServerSession(authOptions);
    return session;
  } catch {
    return null;
  }
}

/**
 * Require authentication for an API route.
 * Returns the session if valid, or a 401 NextResponse if not.
 */
export async function requireAuth() {
  const session = await getAuthSession();
  if (!session) {
    return { session: null, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { session, response: null };
}

/**
 * Check if the current user has admin role.
 */
export function isAdmin(session: { user?: { role?: string } } | null): boolean {
  return (session?.user as { role?: string })?.role === 'admin';
}
