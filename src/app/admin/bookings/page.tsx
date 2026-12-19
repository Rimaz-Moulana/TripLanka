'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Send } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import { formatMoneyDirect } from '@/lib/currency';

interface BookingRow {
  id: string;
  bookingReference: string;
  status: string;
  startDate: string;
  endDate: string;
  totalAmount: string;
  currencyCode: string;
  totalAmountLkr: string;
  paidAmountLkr: string;
  traveler: { user: { firstName: string; lastName: string; email: string } };
  vehicleAssignments: Array<{ vehicle: { id: string; registrationNumber: string; brand: string; model: string } }>;
  driverAssignments: Array<{ driver: { id: string; fullName: string } }>;
}

interface QuotationRow {
  id: string;
  quotationNumber: string;
  status: string;
  totalAmount: string;
  currencyCode: string;
  travelRequest: { referenceNumber: string };
}

function AdminBookingsInner() {
  const params = useSearchParams();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [quotations, setQuotations] = useState<QuotationRow[]>([]);
  const [requests, setRequests] = useState<Array<{ id: string; referenceNumber: string }>>([]);
  const [vehicles, setVehicles] = useState<Array<{ id: string; registrationNumber: string; brand: string; model: string; status: string }>>([]);
  const [drivers, setDrivers] = useState<Array<{ id: string; fullName: string }>>([]);

  const [selectedRequestId, setSelectedRequestId] = useState(params.get('requestId') || '');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [items, setItems] = useState([
    { category: 'VEHICLE', title: 'Private SUV / Van (Chauffeur Driven)', quantity: 5, unitPrice: 100 },
    { category: 'DRIVER', title: 'English-Speaking Chauffeur Guide', quantity: 5, unitPrice: 35 },
  ]);

  const [assignState, setAssignState] = useState<Record<string, { vehicleId: string; driverId: string }>>({});
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [b, q, r, v, d] = await Promise.all([
      apiFetch<BookingRow[]>('/bookings'),
      apiFetch<QuotationRow[]>('/quotations'),
      apiFetch<Array<{ id: string; referenceNumber: string }>>('/travel-requests'),
      apiFetch<Array<{ id: string; registrationNumber: string; brand: string; model: string; status: string }>>('/vehicles'),
      apiFetch<Array<{ id: string; fullName: string }>>('/drivers'),
    ]);
    setBookings(b.data ?? []);
    setQuotations(q.data ?? []);
    setRequests(r.data ?? []);
    setVehicles(v.data ?? []);
    setDrivers(d.data ?? []);
    if (!selectedRequestId && r.data?.[0]) setSelectedRequestId(r.data[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const createAndSendQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const created = await apiFetch<{ id: string; quotationNumber: string }>('/quotations', {
        method: 'POST',
        body: JSON.stringify({
          travelRequestId: selectedRequestId,
          currencyCode,
          discountAmount: Number(discountAmount) || 0,
          items,
        }),
      });
      await apiFetch(`/quotations/${created.data.id}/send`, { method: 'POST' });
      setMsg(`Quotation ${created.data.quotationNumber} created and sent to traveler.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const assignResources = async (bookingId: string) => {
    setError('');
    setMsg('');
    const sel = assignState[bookingId];
    try {
      if (sel?.vehicleId) {
        await apiFetch(`/vehicles/${sel.vehicleId}/assign`, { method: 'POST', body: JSON.stringify({ bookingId }) });
      }
      if (sel?.driverId) {
        await apiFetch(`/drivers/${sel.driverId}/assign`, { method: 'POST', body: JSON.stringify({ bookingId }) });
      }
      setMsg('Vehicle/Driver assigned successfully without conflicts.');
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const transitionBooking = async (bookingId: string, toStatus: string) => {
    setError('');
    try {
      await apiFetch(`/bookings/${bookingId}/transition`, {
        method: 'POST',
        body: JSON.stringify({ toStatus }),
      });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quotations, Bookings & Dispatch</h1>
        <p className="text-sm text-slate-600">Generate itemized multi-currency quotations, confirm bookings, and assign vehicles & drivers safely.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createAndSendQuotation} className="bg-white rounded-3xl border p-6 space-y-4">
          <h2 className="font-bold text-lg">Create & Send Quotation</h2>
          <div className="grid grid-cols-3 gap-3">
            <select value={selectedRequestId} onChange={(e) => setSelectedRequestId(e.target.value)} className="col-span-2 h-10 rounded-md border px-3 text-sm">
              {requests.map((r) => (
                <option key={r.id} value={r.id}>{r.referenceNumber}</option>
              ))}
            </select>
            <select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="h-10 rounded-md border px-3 text-sm">
              {['USD', 'LKR', 'EUR', 'GBP', 'AUD'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-6 gap-2">
                <select
                  value={item.category}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, category: e.target.value } : it)))}
                  className="col-span-2 h-9 rounded-md border px-2 text-xs"
                >
                  {['VEHICLE', 'DRIVER', 'ACCOMMODATION', 'ACTIVITY', 'TOUR_GUIDE', 'OTHER'].map((c) => <option key={c}>{c}</option>)}
                </select>
                <Input
                  className="col-span-2 h-9 text-xs"
                  value={item.title}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))}
                />
                <Input
                  type="number"
                  className="h-9 text-xs"
                  value={item.quantity}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) } : it)))}
                />
                <Input
                  type="number"
                  className="h-9 text-xs"
                  value={item.unitPrice}
                  onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) } : it)))}
                />
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setItems([...items, { category: 'ACCOMMODATION', title: 'Hotels & Breakfast', quantity: 4, unitPrice: 150 }])}
              className="gap-1 rounded-xl text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </Button>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs">
              <span>Discount:</span>
              <Input type="number" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} className="w-24 h-8 text-xs" />
            </div>
            <Button type="submit" disabled={!selectedRequestId} className="rounded-xl gap-1.5">
              <Send className="w-4 h-4" /> Create & Send Quote
            </Button>
          </div>
        </form>

        <div className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Recent Quotations</h2>
          <div className="divide-y max-h-72 overflow-y-auto text-sm">
            {quotations.map((q) => (
              <div key={q.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold">{q.quotationNumber}</p>
                  <p className="text-xs text-slate-500">Request: {q.travelRequest.referenceNumber}</p>
                </div>
                <div className="text-right space-y-1">
                  <StatusBadge status={q.status} />
                  <p className="text-xs font-bold text-primary">{formatMoneyDirect(q.totalAmount, q.currencyCode)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Bookings & Fleet/Driver Dispatch</h2>
        {bookings.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg text-slate-900">{b.bookingReference}</span>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {b.traveler.user.firstName} {b.traveler.user.lastName} · {b.startDate.slice(0, 10)} → {b.endDate.slice(0, 10)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {b.status === 'PENDING' && (
                  <Button size="sm" onClick={() => transitionBooking(b.id, 'CONFIRMED')} className="rounded-xl">
                    Confirm Booking
                  </Button>
                )}
                {b.status === 'CONFIRMED' && (
                  <Button size="sm" variant="secondary" onClick={() => transitionBooking(b.id, 'IN_PROGRESS')} className="rounded-xl">
                    Start Trip
                  </Button>
                )}
                {['CONFIRMED', 'IN_PROGRESS'].includes(b.status) && (
                  <Button size="sm" variant="outline" onClick={() => transitionBooking(b.id, 'COMPLETED')} className="rounded-xl">
                    Complete Trip
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  Vehicle ({b.vehicleAssignments[0]?.vehicle.registrationNumber || 'Unassigned'})
                </p>
                <select
                  value={assignState[b.id]?.vehicleId || ''}
                  onChange={(e) =>
                    setAssignState({
                      ...assignState,
                      [b.id]: { vehicleId: e.target.value, driverId: assignState[b.id]?.driverId || '' },
                    })
                  }
                  className="w-full h-9 rounded-md border px-2 text-xs"
                >
                  <option value="">Select vehicle to assign...</option>
                  {vehicles
                    .filter((v) => v.status !== 'UNDER_MAINTENANCE' && v.status !== 'INACTIVE')
                    .map((v) => (
                      <option key={v.id} value={v.id}>{v.registrationNumber} ({v.brand} {v.model})</option>
                    ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  Driver ({b.driverAssignments[0]?.driver.fullName || 'Unassigned'})
                </p>
                <select
                  value={assignState[b.id]?.driverId || ''}
                  onChange={(e) =>
                    setAssignState({
                      ...assignState,
                      [b.id]: { vehicleId: assignState[b.id]?.vehicleId || '', driverId: e.target.value },
                    })
                  }
                  className="w-full h-9 rounded-md border px-2 text-xs"
                >
                  <option value="">Select driver to assign...</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.fullName}</option>
                  ))}
                </select>
              </div>

              <Button size="sm" variant="outline" onClick={() => assignResources(b.id)} className="rounded-xl">
                Assign Vehicle / Driver
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-500">Loading bookings...</div>}>
      <AdminBookingsInner />
    </Suspense>
  );
}
