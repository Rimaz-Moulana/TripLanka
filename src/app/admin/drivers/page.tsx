'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface DriverRow {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  licenseNumber: string;
  licenseExpiry: string;
  languages: string[];
  experienceYears: number;
  employmentStatus: string;
  isAvailable: boolean;
  rating: string;
  assignments: Array<{ booking: { bookingReference: string; startDate: string; endDate: string } }>;
}

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState<DriverRow[]>([]);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    licenseNumber: '',
    licenseExpiry: '2028-12-31',
    experienceYears: '5',
    createUserAccount: true,
    password: 'TripLanka@2026!',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const res = await apiFetch<DriverRow[]>('/drivers');
    setDrivers(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const createDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/drivers', { method: 'POST', body: JSON.stringify(form) });
      setMsg(`Driver ${form.fullName} registered.`);
      setForm({ ...form, fullName: '', phone: '', email: '', licenseNumber: '' });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Driver Management</h1>
        <p className="text-sm text-slate-600">Register drivers, manage portal logins, track license expiry, and prevent overlapping assignments.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      <form onSubmit={createDriver} className="bg-white rounded-3xl border p-6 space-y-4">
        <h2 className="font-bold text-lg">Register Driver</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input required placeholder="Phone (+94 77 ...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input type="email" placeholder="Email (for Driver Portal)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input required placeholder="Driving License No" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
          <Input type="date" required value={form.licenseExpiry} onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })} />
          <Input type="number" placeholder="Years Experience" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <input type="checkbox" checked={form.createUserAccount} onChange={(e) => setForm({ ...form, createUserAccount: e.target.checked })} className="accent-primary" />
          Also create Driver Portal login account (uses entered email & default password)
        </label>
        <Button type="submit" className="rounded-xl">Register Driver</Button>
      </form>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-400 border-b bg-slate-50">
              <th className="p-3.5">Driver</th>
              <th className="p-3.5">License & Expiry</th>
              <th className="p-3.5">Languages / Exp</th>
              <th className="p-3.5">Assigned Trips</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.id} className="border-b border-slate-100">
                <td className="p-3.5">
                  <p className="font-bold text-slate-900">{d.fullName}</p>
                  <p className="text-xs text-slate-500">{d.phone} {d.email ? `· ${d.email}` : ''}</p>
                </td>
                <td className="p-3.5 text-xs text-slate-600">
                  {d.licenseNumber}<br />Exp: {d.licenseExpiry.slice(0, 10)}
                </td>
                <td className="p-3.5 text-xs text-slate-600">
                  {(Array.isArray(d.languages) ? d.languages : []).join(', ')} ({d.experienceYears} yrs)
                </td>
                <td className="p-3.5 text-xs text-slate-600">
                  {d.assignments.length === 0 ? 'Available' : d.assignments.map((a) => `${a.booking.bookingReference}`).join(', ')}
                </td>
                <td className="p-3.5"><StatusBadge status={d.employmentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
