import 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name: string;
      email?: string | null;
      role: string;
    };
    accessToken?: string;
    provider?: string;
  }

  interface User {
    id: string;
    name: string;
    email?: string | null;
    role?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: string;
    accessToken?: string;
    accessTokenExpires?: number;
    refreshToken?: string;
    provider?: string;
  }
}
