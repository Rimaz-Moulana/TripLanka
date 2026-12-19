'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Compass from 'lucide-react/icons/compass';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/components/providers/AuthProvider';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    try {
      const user = await login(values.email, values.password);
      const isStaff = user.roles.some((r) =>
        ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
      );
      const isDriver = user.roles.includes('DRIVER');
      const next = searchParams.get('next');
      if (next) {
        const nextAllowed =
          (next.startsWith('/admin') && isStaff) ||
          (next.startsWith('/driver') && isDriver) ||
          (next.startsWith('/portal') && !isStaff && !isDriver) ||
          (!next.startsWith('/admin') && !next.startsWith('/driver') && !next.startsWith('/portal'));
        if (nextAllowed) {
          router.push(next);
          return;
        }
      }
      if (isStaff) {
        router.push('/admin');
      } else if (isDriver) {
        router.push('/driver');
      } else {
        router.push('/portal');
      }
    } catch (err) {
      setError((err as Error).message || 'Sign in failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 text-primary font-black text-2xl">
            <Compass className="w-7 h-7" />
            <span>TRIPLANKA</span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
          <p className="text-sm text-slate-500">Access your Traveler, Driver, or Operations Portal</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm font-medium">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Address</label>
            <Input type="email" placeholder="you@example.com" {...register('email')} className="h-11 rounded-xl" />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-700">Password</label>
              <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <Input type="password" placeholder="••••••••" {...register('password')} className="h-11 rounded-xl" />
            {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full h-11 rounded-xl font-bold">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="border-t pt-4 space-y-2">
          <p className="text-xs text-slate-500 text-center">Quick Demo Accounts (Password: TripLanka@2026!)</p>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {[
              { label: 'Super Admin', email: 'superadmin@triplanka.com' },
              { label: 'Travel Manager', email: 'manager@triplanka.com' },
              { label: 'Driver', email: 'driver1@triplanka.com' },
              { label: 'Traveler', email: 'traveler@example.com' },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setValue('email', demo.email);
                  setValue('password', 'TripLanka@2026!');
                }}
                className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-primary/10 hover:text-primary font-medium text-slate-700"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-slate-600">
          New to Sri Lanka?{' '}
          <Link href="/register" className="text-primary font-semibold hover:underline">
            Create Traveler Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f5ef]" />}>
      <LoginForm />
    </Suspense>
  );
}
