import NextAuth, { type NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import AzureADProvider from 'next-auth/providers/azure-ad';

// Determine which providers are enabled
const azureEnabled = !!(
  process.env.AZURE_AD_CLIENT_ID &&
  process.env.AZURE_AD_CLIENT_SECRET &&
  process.env.AZURE_AD_TENANT_ID
);

const providers: NextAuthOptions['providers'] = [
  CredentialsProvider({
    id: 'credentials',
    name: 'Username & Password',
    credentials: {
      username: { label: 'Username', type: 'text', placeholder: 'Enter your name' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials) {
      if (!credentials?.username || !credentials?.password) {
        return null;
      }

      const adminUser = process.env.AUTH_ADMIN_USER || 'admin';
      const adminPass = process.env.AUTH_ADMIN_PASSWORD || 'admin123';

      const teamUsersRaw = process.env.AUTH_TEAM_USERS || '';
      const teamUsers = teamUsersRaw.split(',').map((u) => {
        const [username, password] = u.split(':');
        return { username: username?.trim(), password: password?.trim() };
      });

      const allUsers = [
        { username: adminUser, password: adminPass, role: 'admin' as const },
        ...teamUsers.map((u) => ({ ...u, role: 'member' as const })),
      ];

      const found = allUsers.find(
        (u) => u.username === credentials.username && u.password === credentials.password
      );

      if (!found) {
        return null;
      }

      return {
        id: found.username,
        name: found.username,
        role: found.role,
      };
    },
  }),
];

// Add Azure AD provider if configured
if (azureEnabled) {
  providers.push(
    AzureADProvider({
      id: 'azure-ad',
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
      authorization: {
        params: {
          scope: 'openid profile email User.Read Files.ReadWrite.All offline_access',
        },
      },
    })
  );
}

// Token refresh helper for Azure AD
async function refreshAzureToken(token: string): Promise<{ access_token: string; expires_in: number; refresh_token: string } | null> {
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
          refresh_token: token,
          scope: 'openid profile email User.Read Files.ReadWrite.All offline_access',
        }),
      }
    );
    return await response.json();
  } catch {
    return null;
  }
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: 'jwt',
    maxAge: 12 * 60 * 60,
  },
  useSecureCookies: false,
  cookies: {
    sessionToken: {
      name: 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: false,
      },
    },
    csrfToken: {
      name: 'next-auth.csrf-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: false,
      },
    },
    callbackUrl: {
      name: 'next-auth.callback-url',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: false,
      },
    },
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user && account) {
        if (account.provider === 'azure-ad') {
          const adminEmailsRaw = process.env.AUTH_AZURE_ADMIN_EMAILS || '';
          const adminEmails = adminEmailsRaw.split(',').map((e) => e.trim().toLowerCase());
          const userEmail = user.email || '';

          token.role = adminEmails.includes(userEmail.toLowerCase())
            ? 'admin'
            : 'member';
          token.id = user.id;
          token.accessToken = account.access_token;
          token.accessTokenExpires = Date.now() + (account.expires_at ? account.expires_at * 1000 : 3600 * 1000);
          token.refreshToken = account.refresh_token;
          token.provider = 'azure-ad';
        } else {
          token.role = (user as { role?: string }).role || 'member';
          token.id = user.id;
          token.provider = 'credentials';
        }
        return token;
      }

      if (
        token.provider === 'azure-ad' &&
        token.accessTokenExpires &&
        Date.now() > token.accessTokenExpires
      ) {
        if (token.refreshToken) {
          const refreshed = await refreshAzureToken(token.refreshToken);
          if (refreshed?.access_token) {
            token.accessToken = refreshed.access_token;
            token.accessTokenExpires = Date.now() + refreshed.expires_in * 1000;
            token.refreshToken = refreshed.refresh_token || token.refreshToken;
          } else {
            token.accessToken = undefined;
          }
        } else {
          token.accessToken = undefined;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
      }
      session.accessToken = token.accessToken;
      session.provider = token.provider;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET || 'fleethub-default-secret-change-in-production',
};

export const azureADEnabled = azureEnabled;

// Simple handler — no per-request hacks
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
