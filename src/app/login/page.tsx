'use client';

import { useState, useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Car, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [azureLoading, setAzureLoading] = useState(false);
  const [azureEnabled, setAzureEnabled] = useState(false);
  const [providersLoaded, setProvidersLoaded] = useState(false);

  // Redirect to main page if already authenticated
  useEffect(() => {
    if (status === 'authenticated') {
      window.location.href = '/';
    }
  }, [status]);

  useEffect(() => {
    fetch('/api/auth/providers')
      .then((res) => res.json())
      .then((data) => {
        setAzureEnabled(data.azureAd || false);
        setProvidersLoaded(true);
      })
      .catch(() => setProvidersLoaded(true));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Use custom login endpoint that bypasses NextAuth CSRF
      // This is required for reverse proxy setups (Caddy, nginx) where
      // the browser's origin differs from the internal server URL
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Invalid username or password. Please try again.');
      } else {
        // Hard navigation to ensure session cookie is read fresh
        window.location.href = '/';
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAzureSignIn = async () => {
    setAzureLoading(true);
    setError('');
    try {
      await signIn('azure-ad', {
        callbackUrl: '/',
        redirect: true,
      });
    } catch {
      setError('Microsoft sign-in failed. Please try again or use password login.');
      setAzureLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#ffffff] p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="h-14 w-14 rounded-[10px] bg-[#181d26] flex items-center justify-center mx-auto mb-5">
            <Car className="h-7 w-7 text-[#ffffff]" />
          </div>
          <h1 className="text-3xl font-normal tracking-tight text-[#181d26]">FleetHub</h1>
          <p className="text-sm text-[#41454d] mt-2">Fleet Management System</p>
        </div>

        {/* Login Card - clean, hairline border */}
        <Card className="border border-[#dddddd] shadow-none">
          <CardHeader className="text-center pb-5">
            <CardTitle className="text-lg font-normal text-[#181d26]">Team Login</CardTitle>
            <CardDescription className="text-sm text-[#41454d]">
              Sign in to access the fleet management system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" data-testid="login-error" className="mb-5 border-[#dc2626]">
                <AlertDescription className="text-sm">{error}</AlertDescription>
              </Alert>
            )}

            {/* Microsoft SSO Button */}
            {providersLoaded && azureEnabled && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 gap-3 mb-5 border-[#dddddd] rounded-[12px] font-medium text-sm hover:bg-[#f8fafc] hover:border-[#181d26] transition-colors"
                  onClick={handleAzureSignIn}
                  disabled={azureLoading}
                >
                  {azureLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 21 21" fill="none">
                      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                    </svg>
                  )}
                  <span className="font-medium">
                    {azureLoading ? 'Signing in with Microsoft...' : 'Sign in with Microsoft'}
                  </span>
                </Button>

                {/* Divider */}
                <div className="relative my-5">
                  <Separator className="bg-[#dddddd]" />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#ffffff] px-3 text-xs text-[#41454d]">
                    or sign in with password
                  </span>
                </div>
              </>
            )}

            {/* Credentials Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium text-[#333840]">
                  Username
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                  className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-[#333840]">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="h-11 pr-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#41454d] hover:text-[#181d26] transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-11 rounded-[12px] font-medium text-sm"
                disabled={loading || !username.trim() || !password.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-xs text-center text-[#41454d] mt-8">
          Contact your team admin for login credentials.
        </p>
      </div>
    </div>
  );
}
