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

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'First name is required'),
    lastName: z.string().min(2, 'Last name is required'),
    email: z.string().email('Valid email required'),
    phone: z.string().min(6, 'Mobile / WhatsApp number is required'),
    country: z.string().min(2, 'Country is required'),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, { message: 'Please accept terms & conditions' }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register: registerTraveler } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setError(null);
    try {
      await registerTraveler(values);
      const next = searchParams.get('next');
      router.push(next || '/portal');
    } catch (err) {
      setError((err as Error).message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 text-primary font-black text-2xl">
            <Compass className="w-7 h-7" />
            <span>TRIPLANKA</span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Create Traveler Account</h1>
          <p className="text-sm text-slate-500">Plan custom Sri Lanka trips, review quotations & track your itinerary</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm font-medium">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">First Name *</label>
              <Input {...register('firstName')} placeholder="Sarah" className="h-11 rounded-xl" />
              {errors.firstName && <p className="text-xs text-red-600">{errors.firstName.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Last Name *</label>
              <Input {...register('lastName')} placeholder="Jenkins" className="h-11 rounded-xl" />
              {errors.lastName && <p className="text-xs text-red-600">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Address *</label>
            <Input type="email" {...register('email')} placeholder="sarah@example.com" className="h-11 rounded-xl" />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Mobile / WhatsApp *</label>
              <Input {...register('phone')} placeholder="+44 7700 900123" className="h-11 rounded-xl" />
              {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Country *</label>
              <Input {...register('country')} placeholder="United Kingdom" className="h-11 rounded-xl" />
              {errors.country && <p className="text-xs text-red-600">{errors.country.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Password *</label>
              <Input type="password" {...register('password')} placeholder="Min 8 chars, 1 upper, 1 digit" className="h-11 rounded-xl" />
              {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Confirm Password *</label>
              <Input type="password" {...register('confirmPassword')} placeholder="Repeat password" className="h-11 rounded-xl" />
              {errors.confirmPassword && <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>}
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
            <input type="checkbox" {...register('acceptTerms')} className="mt-0.5 accent-primary" />
            <span>I agree to the TripLanka Terms of Service and Privacy Policy.</span>
          </label>
          {errors.acceptTerms && <p className="text-xs text-red-600">{errors.acceptTerms.message}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full h-11 rounded-xl font-bold">
            {isSubmitting ? 'Creating Account...' : 'Create Traveler Account'}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f5ef]" />}>
      <RegisterForm />
    </Suspense>
  );
}
