import { NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';

const SECRET = process.env.NEXTAUTH_SECRET || 'fleethub-default-secret-change-in-production';

// Max session age matching NextAuth config (12 hours)
const MAX_AGE = 12 * 60 * 60;

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }

    // Validate credentials (same logic as NextAuth CredentialsProvider)
    const adminUser = process.env.AUTH_ADMIN_USER || 'admin';
    const adminPass = process.env.AUTH_ADMIN_PASSWORD || 'admin123';

    const teamUsersRaw = process.env.AUTH_TEAM_USERS || '';
    const teamUsers = teamUsersRaw.split(',').map((u: string) => {
      const [user, pass] = u.split(':');
      return { username: user?.trim(), password: pass?.trim() };
    });

    const allUsers = [
      { username: adminUser, password: adminPass, role: 'admin' as const },
      ...teamUsers.map((u: { username?: string; password?: string }) => ({
        ...u,
        role: 'member' as const,
      })),
    ];

    const found = allUsers.find(
      (u) => u.username === username && u.password === password
    );

    if (!found) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Create JWT using next-auth's own JWT encoder
    const token = await encode({
      token: {
        id: found.username,
        name: found.username,
        role: found.role,
        provider: 'credentials',
      },
      secret: SECRET,
      maxAge: MAX_AGE,
    });

    // Set the session cookie (same name next-auth uses)
    const response = NextResponse.json({
      success: true,
      user: { name: found.username, role: found.role },
    });

    response.cookies.set('next-auth.session-token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
