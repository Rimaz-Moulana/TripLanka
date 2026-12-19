'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface TravelerProfile {
  nationality?: string | null;
  passportNumberMasked?: string | null;
  preferredLanguage?: string;
  emergencyContact?: string | null;
  user: { firstName: string; lastName: string; email: string; phone?: string | null; country?: string | null };
}

export default function TravelerProfilePage() {
  const [profile, setProfile] = useState<TravelerProfile | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    country: '',
    nationality: '',
    passportNumber: '',
    emergencyContact: '',
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  useEffect(() => {
    apiFetch<TravelerProfile>('/travelers/me').then((res) => {
      setProfile(res.data);
      setForm({
        firstName: res.data.user.firstName || '',
        lastName: res.data.user.lastName || '',
        phone: res.data.user.phone || '',
        country: res.data.user.country || '',
        nationality: res.data.nationality || '',
        passportNumber: '',
        emergencyContact: res.data.emergencyContact || '',
      });
    });
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    const res = await apiFetch<TravelerProfile>('/travelers/me', {
      method: 'PATCH',
      body: JSON.stringify({
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        country: form.country,
        nationality: form.nationality,
        ...(form.passportNumber ? { passportNumber: form.passportNumber } : {}),
        emergencyContact: form.emergencyContact,
      }),
    });
    setProfile(res.data);
    setForm((prev) => ({ ...prev, passportNumber: '' }));
    setSavedMsg('Profile saved securely.');
  };

  const sendSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await apiFetch('/cms/public/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        name: `${form.firstName} ${form.lastName}`,
        email: profile.user.email,
        phone: form.phone,
        subject: supportSubject,
        message: supportMsg,
        source: 'support_portal',
      }),
    });
    setSupportSent(true);
    setSupportSubject('');
    setSupportMsg('');
  };

  if (!profile) return <div className="p-8 text-slate-500">Loading profile...</div>;

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile & Support</h1>
        <p className="text-sm text-slate-600">Passport numbers are encrypted at rest and masked on display.</p>
      </div>

      <form onSubmit={saveProfile} className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4">
        <h2 className="text-lg font-bold">Traveler Information</h2>
        {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{savedMsg}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">First Name</label>
            <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Last Name</label>
            <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Phone / WhatsApp</label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Country</label>
            <Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Nationality</label>
            <Input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Passport Number {profile.passportNumberMasked ? `(Saved: ${profile.passportNumberMasked})` : '(Optional until confirmation)'}
            </label>
            <Input
              value={form.passportNumber}
              onChange={(e) => setForm({ ...form, passportNumber: e.target.value })}
              placeholder="Enter new passport number to update"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label className="text-xs font-semibold text-slate-600">Emergency Contact</label>
            <Input value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
          </div>
        </div>
        <Button type="submit" className="rounded-xl">Save Profile</Button>
      </form>

      <form onSubmit={sendSupport} className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4">
        <h2 className="text-lg font-bold">Request Support</h2>
        {supportSent && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">Support request sent!</div>}
        <Input required value={supportSubject} onChange={(e) => setSupportSubject(e.target.value)} placeholder="Subject (e.g. Flight arrival update)" />
        <textarea
          required
          value={supportMsg}
          onChange={(e) => setSupportMsg(e.target.value)}
          placeholder="How can our Sri Lanka operations desk help?"
          className="w-full min-h-[100px] rounded-xl border border-slate-200 p-3 text-sm"
        />
        <Button type="submit" variant="secondary" className="rounded-xl">Send Support Request</Button>
      </form>
    </div>
  );
}
