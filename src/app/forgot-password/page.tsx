'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ message: string; resetTokenPreview?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSentMessage(res.data.message);
      if (res.data.resetTokenPreview) setPreviewToken(res.data.resetTokenPreview);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border p-8 space-y-5">
        <h1 className="text-2xl font-bold text-slate-900">Forgot Password</h1>
        <p className="text-sm text-slate-500">Enter your registered email to receive a password reset token.</p>
        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
        {sentMessage ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm space-y-2">
            <p>{sentMessage}</p>
            {previewToken && (
              <Link href={`/reset-password?token=${previewToken}`} className="text-primary font-bold underline block">
                Continue to Reset Password →
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            <Button type="submit" className="w-full rounded-xl">Send Reset Link</Button>
          </form>
        )}
        <Link href="/login" className="block text-center text-sm text-primary hover:underline">Back to Sign In</Link>
      </div>
    </div>
  );
}
