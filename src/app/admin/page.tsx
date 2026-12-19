'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarCheck, Car, Compass, Users, Wallet } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';

interface SummaryData {
  totalTravelers: number;
  totalRequests: number;
  pendingRequests: number;
  confirmedTrips: number;
  completedTrips: number;
  cancelledTrips: number;
  availableVehicles: number;
  totalVehicles: number;
  activeDrivers: number;
  totalRevenueLkr: number;
  totalExpensesLkr: number;
  netMarginLkr: number;
  expiringDocumentsCount: number;
  recentActivities: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor?: { firstName: string; lastName: string; email: string } | null;
  }>;
}

export default function AdminOverviewPage() {
  const { currencies, displayCurrency } = usePlatform();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SummaryData>('/reports/summary')
      .then((res) => setSummary(res.data))
      .catch((err) => setError((err as Error).message));
  }, []);

  if (error) return <div className="p-4 rounded-xl bg-amber-50 text-amber-800 text-sm">Summary unavailable: {error}</div>;
  if (!summary) return <div className="p-8 text-slate-500">Loading operational telemetry...</div>;

  const fmtLkr = (v: number) =>
    currencies.length > 0 ? `${formatMoneyFromLkr(v, displayCurrency, currencies)} (Rs. ${v.toLocaleString()})` : `Rs. ${v.toLocaleString()}`;

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Operations & System Monitoring</h1>
        <p className="text-sm text-slate-600">Real-time snapshot across travelers, requests, fleet, drivers, and revenue.</p>
      </div>

      {summary.expiringDocumentsCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="text-sm font-medium text-amber-900">
              {summary.expiringDocumentsCount} vehicle or driver document(s) expiring within 45 days.
            </p>
          </div>
          <Link href="/admin/vehicles" className="text-xs font-bold text-amber-900 underline">
            Review Fleet & Licenses →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Travelers</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary.totalTravelers}</p>
          <p className="text-xs text-slate-500 mt-1">{summary.totalRequests} total travel requests</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Pending Requests</span>
            <Compass className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary.pendingRequests}</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting planning or quotation</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Confirmed / Active Trips</span>
            <CalendarCheck className="w-4 h-4 text-secondary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{summary.confirmedTrips}</p>
          <p className="text-xs text-slate-500 mt-1">
            {summary.completedTrips} completed · {summary.cancelledTrips} cancelled
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Fleet & Drivers Ready</span>
            <Car className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {summary.availableVehicles}/{summary.totalVehicles}
          </p>
          <p className="text-xs text-slate-500 mt-1">{summary.activeDrivers} active drivers ready</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Collected Revenue</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700">{fmtLkr(summary.totalRevenueLkr)}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold uppercase text-slate-400">Recorded Expenses</div>
          <p className="text-2xl font-bold text-rose-700">{fmtLkr(summary.totalExpensesLkr)}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold uppercase text-slate-400">Net Operating Margin</div>
          <p className="text-2xl font-bold text-primary">{fmtLkr(summary.netMarginLkr)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-bold text-slate-900">Recent System Activity & Audit Trail</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-400 border-b">
                <th className="py-2">Action</th>
                <th className="py-2">Entity</th>
                <th className="py-2">Actor</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {summary.recentActivities.map((act) => (
                <tr key={act.id} className="border-b border-slate-100">
                  <td className="py-2.5 font-semibold text-slate-800">{act.action}</td>
                  <td className="py-2.5 text-slate-600">{act.entityType}</td>
                  <td className="py-2.5 text-slate-600">
                    {act.actor ? `${act.actor.firstName} ${act.actor.lastName} (${act.actor.email})` : 'System'}
                  </td>
                  <td className="py-2.5 text-xs text-slate-400">{new Date(act.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
