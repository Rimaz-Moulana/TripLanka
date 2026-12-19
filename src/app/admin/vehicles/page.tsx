'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Wrench } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface VehicleRow {
  id: string;
  registrationNumber: string;
  category: string;
  brand: string;
  model: string;
  manufacturingYear: number;
  passengerCapacity: number;
  luggageCapacity: number;
  fuelType: string;
  currentMileageKm: number;
  status: string;
  insuranceExpiry?: string | null;
  revenueLicenseExpiry?: string | null;
  assignments: Array<{ booking: { bookingReference: string; startDate: string; endDate: string } }>;
}

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [expiring, setExpiring] = useState<Array<{ id: string; registrationNumber: string; insuranceExpiry?: string; revenueLicenseExpiry?: string }>>([]);
  const [form, setForm] = useState({
    registrationNumber: '',
    category: 'SUV',
    brand: '',
    model: '',
    manufacturingYear: '2022',
    passengerCapacity: '5',
    luggageCapacity: '5',
    fuelType: 'Diesel',
    currentMileageKm: '15000',
    insuranceExpiry: '2027-12-31',
    revenueLicenseExpiry: '2027-12-31',
  });
  const [maintVehicleId, setMaintVehicleId] = useState('');
  const [maintForm, setMaintForm] = useState({ serviceType: 'Routine Service', description: '', serviceDate: new Date().toISOString().slice(0, 10), costLkr: '25000' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [v, exp] = await Promise.all([
      apiFetch<VehicleRow[]>('/vehicles'),
      apiFetch<typeof expiring>('/vehicles/expiring-documents?days=60'),
    ]);
    setVehicles(v.data ?? []);
    setExpiring(exp.data ?? []);
    if (v.data?.[0] && !maintVehicleId) setMaintVehicleId(v.data[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const createVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/vehicles', { method: 'POST', body: JSON.stringify(form) });
      setMsg(`Vehicle ${form.registrationNumber.toUpperCase()} registered.`);
      setForm({ ...form, registrationNumber: '', brand: '', model: '' });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const logMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintVehicleId) return;
    await apiFetch(`/vehicles/${maintVehicleId}/maintenance`, {
      method: 'POST',
      body: JSON.stringify({ ...maintForm, status: 'COMPLETED' }),
    });
    setMsg('Maintenance record logged and synced to Finance Expenses.');
    setMaintForm({ ...maintForm, description: '' });
    await load();
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Fleet Vehicle Management</h1>
        <p className="text-sm text-slate-600">Manage company vehicles, availability schedules, maintenance, and license expiry alerts.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      {expiring.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            <b>Document Alert:</b> {expiring.map((v) => v.registrationNumber).join(', ')} have insurance or revenue license expiring within 60 days.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createVehicle} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Register New Vehicle</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Reg No (WP-CAB-1234)" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['SEDAN', 'SUV', 'LUXURY', 'VAN', 'MINI_BUS', 'BUS'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input required placeholder="Brand (Toyota)" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            <Input required placeholder="Model (HiAce KDH)" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            <Input type="number" placeholder="Year" value={form.manufacturingYear} onChange={(e) => setForm({ ...form, manufacturingYear: e.target.value })} />
            <Input type="number" placeholder="Seats" value={form.passengerCapacity} onChange={(e) => setForm({ ...form, passengerCapacity: e.target.value })} />
            <Input type="number" placeholder="Luggage" value={form.luggageCapacity} onChange={(e) => setForm({ ...form, luggageCapacity: e.target.value })} />
            <Input placeholder="Fuel (Diesel/Petrol)" value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} />
          </div>
          <Button type="submit" className="rounded-xl">Register Vehicle</Button>
        </form>

        <form onSubmit={logMaintenance} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2"><Wrench className="w-4 h-4 text-primary" /> Log Vehicle Maintenance</h2>
          <select value={maintVehicleId} onChange={(e) => setMaintVehicleId(e.target.value)} className="w-full h-10 rounded-md border px-3 text-sm">
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.registrationNumber} — {v.brand} {v.model}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Service Type" value={maintForm.serviceType} onChange={(e) => setMaintForm({ ...maintForm, serviceType: e.target.value })} />
            <Input type="date" required value={maintForm.serviceDate} onChange={(e) => setMaintForm({ ...maintForm, serviceDate: e.target.value })} />
            <Input type="number" required placeholder="Cost (LKR)" value={maintForm.costLkr} onChange={(e) => setMaintForm({ ...maintForm, costLkr: e.target.value })} />
            <Input required placeholder="Notes / Vendor" value={maintForm.description} onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })} />
          </div>
          <Button type="submit" variant="secondary" className="rounded-xl">Record Service & Expense</Button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-400 border-b bg-slate-50">
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Capacity</th>
              <th className="p-3.5">Insurance / Revenue Expiry</th>
              <th className="p-3.5">Active Schedule</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className="border-b border-slate-100">
                <td className="p-3.5">
                  <p className="font-bold text-slate-900">{v.registrationNumber}</p>
                  <p className="text-xs text-slate-500">{v.brand} {v.model} ({v.manufacturingYear})</p>
                </td>
                <td className="p-3.5 text-xs font-semibold">{v.category}</td>
                <td className="p-3.5 text-xs text-slate-600">{v.passengerCapacity} pax / {v.luggageCapacity} bags</td>
                <td className="p-3.5 text-xs text-slate-600">
                  Ins: {v.insuranceExpiry?.slice(0, 10) || '—'}<br />
                  Rev: {v.revenueLicenseExpiry?.slice(0, 10) || '—'}
                </td>
                <td className="p-3.5 text-xs text-slate-600">
                  {v.assignments.length === 0 ? 'Free' : v.assignments.map((a) => `${a.booking.bookingReference} (${a.booking.startDate.slice(0, 10)} → ${a.booking.endDate.slice(0, 10)})`).join(', ')}
                </td>
                <td className="p-3.5"><StatusBadge status={v.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
