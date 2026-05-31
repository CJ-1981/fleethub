'use client';

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';

export default function SessionProvider({ children }: { children: ReactNode }) {
  return (
    <NextAuthSessionProvider
      // Ensure session fetching uses the current origin (works behind proxies)
      basePath="/api/auth"
    >
      {children}
    </NextAuthSessionProvider>
  );
}
