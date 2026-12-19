'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api';

function ResetPasswordForm() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border p-8 space-y-5">
        <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
        {done ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm space-y-3">
            <p>Your password has been reset successfully.</p>
            <Link href="/login"><Button className="w-full rounded-xl">Sign In</Button></Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset token" />
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
            <Input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
            <Button type="submit" className="w-full rounded-xl">Reset Password</Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f5ef]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
