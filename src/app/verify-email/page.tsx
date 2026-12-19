'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token missing.');
      return;
    }
    apiFetch<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage((err as Error).message || 'Verification failed.');
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Email Verification</h1>
        <p className={`text-sm ${status === 'error' ? 'text-red-600' : 'text-slate-600'}`}>{message}</p>
        <Link href="/login">
          <Button className="rounded-xl w-full">Continue to Sign In</Button>
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f5ef]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
