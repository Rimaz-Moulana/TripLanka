'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface TravelRequestItem {
  id: string;
  referenceNumber: string;
  status: string;
  arrivalDate: string;
  departureDate: string;
  travelDurationDays: number;
  travelersCount: number;
  preferredVehicleType?: string | null;
  budgetRange?: string | null;
  traveler: { user: { firstName: string; lastName: string; email: string; country?: string | null } };
  assignedTo?: { id: string; firstName: string; lastName: string } | null;
  destinations: Array<{ destination: { name: string } }>;
}

interface WorkflowTransition {
  fromStatus: string;
  toStatus: string;
  actionLabel: string;
  requiresComment: boolean;
}

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<TravelRequestItem[]>([]);
  const [selected, setSelected] = useState<TravelRequestItem | null>(null);
  const [transitions, setTransitions] = useState<WorkflowTransition[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (statusFilter) qs.set('status', statusFilter);
    const [reqs, wf] = await Promise.all([
      apiFetch<TravelRequestItem[]>(`/travel-requests?${qs.toString()}`),
      apiFetch<{ transitions: WorkflowTransition[] }>('/metadata/workflows/travel_request'),
    ]);
    setRequests(reqs.data ?? []);
    setTransitions(wf.data?.transitions ?? []);
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleTransition = async (id: string, toStatus: string) => {
    setError(null);
    try {
      await apiFetch(`/travel-requests/${id}/transition`, {
        method: 'POST',
        body: JSON.stringify({ toStatus, comment: comment || undefined }),
      });
      setComment('');
      await load();
      const refreshed = await apiFetch<TravelRequestItem>(`/travel-requests/${id}`);
      setSelected(refreshed.data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const availableTransitions = selected
    ? transitions.filter((t) => t.fromStatus === selected.status)
    : [];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Travel Requests</h1>
          <p className="text-sm text-slate-600">Workflow transitions are driven by published metadata rules.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search ref or traveler..."
              className="pl-9 w-56 bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            {['SUBMITTED', 'UNDER_REVIEW', 'PLANNING', 'QUOTATION_SENT', 'APPROVED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <Button onClick={load} variant="outline">Search</Button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-400 border-b bg-slate-50">
                <th className="p-3.5">Ref</th>
                <th className="p-3.5">Traveler</th>
                <th className="p-3.5">Dates</th>
                <th className="p-3.5">Pax / Vehicle</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`border-b border-slate-100 cursor-pointer hover:bg-slate-50 ${
                    selected?.id === r.id ? 'bg-primary/5' : ''
                  }`}
                >
                  <td className="p-3.5 font-bold text-primary">{r.referenceNumber}</td>
                  <td className="p-3.5">
                    <p className="font-semibold text-slate-800">{r.traveler.user.firstName} {r.traveler.user.lastName}</p>
                    <p className="text-xs text-slate-400">{r.traveler.user.country || r.traveler.user.email}</p>
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">
                    {r.arrivalDate.slice(0, 10)} → {r.departureDate.slice(0, 10)} ({r.travelDurationDays}d)
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">
                    {r.travelersCount} pax · {r.preferredVehicleType || 'Any'}
                  </td>
                  <td className="p-3.5"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
          {!selected ? (
            <p className="text-sm text-slate-500">Select a travel request to manage workflow transitions, create an itinerary, or generate a quotation.</p>
          ) : (
            <>
              <div className="flex justify-between items-start border-b pb-3">
                <div>
                  <h2 className="font-bold text-lg text-slate-900">{selected.referenceNumber}</h2>
                  <p className="text-xs text-slate-500">{selected.traveler.user.firstName} {selected.traveler.user.lastName}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="text-xs space-y-1 text-slate-600">
                <p><b>Budget:</b> {selected.budgetRange || 'Not specified'}</p>
                <p><b>Destinations:</b> {selected.destinations.map((d) => d.destination.name).join(', ') || 'Flexible'}</p>
              </div>

              <div className="space-y-2 pt-2 border-t">
                <p className="text-xs font-bold uppercase text-slate-400">Workflow Actions</p>
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional transition note..."
                  className="text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  {availableTransitions.map((t) => (
                    <Button
                      key={t.toStatus}
                      size="sm"
                      variant="outline"
                      onClick={() => handleTransition(selected.id, t.toStatus)}
                      className="rounded-xl"
                    >
                      {t.actionLabel}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t flex flex-col gap-2">
                <Link href={`/admin/itineraries?requestId=${selected.id}`}>
                  <Button size="sm" className="w-full rounded-xl">Build Sri Lanka Itinerary</Button>
                </Link>
                <Link href={`/admin/bookings?requestId=${selected.id}`}>
                  <Button size="sm" variant="secondary" className="w-full rounded-xl">Create Quotation</Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
