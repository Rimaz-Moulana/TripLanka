'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CalendarCheck, Compass, FileText, PlusCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';

interface PortalData {
  requests: Array<{ id: string; referenceNumber: string; status: string; arrivalDate: string; travelDurationDays: number }>;
  quotations: Array<{ id: string; quotationNumber: string; status: string; totalAmount: string; currencyCode: string }>;
  bookings: Array<{ id: string; bookingReference: string; status: string; startDate: string; endDate: string; totalAmountLkr: string; paidAmountLkr: string }>;
  notifications: Array<{ id: string; title: string; body: string; isRead: boolean; createdAt: string }>;
}

export default function TravelerDashboardPage() {
  const { currencies, displayCurrency } = usePlatform();
  const [data, setData] = useState<PortalData>({ requests: [], quotations: [], bookings: [], notifications: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<PortalData['requests']>('/travel-requests'),
      apiFetch<PortalData['quotations']>('/quotations'),
      apiFetch<PortalData['bookings']>('/bookings'),
      apiFetch<PortalData['notifications']>('/notifications/me'),
    ])
      .then(([r, q, b, n]) => {
        setData({
          requests: r.data ?? [],
          quotations: q.data ?? [],
          bookings: b.data ?? [],
          notifications: n.data ?? [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-slate-500">Loading your travel overview...</div>;

  const pendingQuotes = data.quotations.filter((q) => ['SENT', 'VIEWED'].includes(q.status));
  const upcomingTrips = data.bookings.filter((b) => ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status));

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Your Sri Lanka Travel Hub</h1>
          <p className="text-sm text-slate-600">Track custom trip requests, review quotations, and manage upcoming bookings.</p>
        </div>
        <Link href="/portal/requests/new">
          <Button className="rounded-xl gap-2">
            <PlusCircle className="w-4 h-4" /> New Travel Request
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Travel Requests</span>
            <Compass className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{data.requests.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Quotations Pending</span>
            <FileText className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{pendingQuotes.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Upcoming Trips</span>
            <CalendarCheck className="w-4 h-4 text-secondary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{upcomingTrips.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Unread Alerts</span>
            <Bell className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{data.notifications.filter((n) => !n.isRead).length}</p>
        </div>
      </div>

      {pendingQuotes.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-amber-900">Action Required: {pendingQuotes.length} Quotation(s) Ready for Review</h2>
            <p className="text-xs text-amber-800 mt-0.5">Review itemized pricing and approve to confirm your booking.</p>
          </div>
          <Link href="/portal/quotations">
            <Button size="sm" className="rounded-xl">Review Quotations</Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900">Recent Bookings</h2>
            <Link href="/portal/bookings" className="text-xs text-primary font-semibold hover:underline">View all</Link>
          </div>
          {data.bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings yet. Submit a travel request to receive a tailored quotation.</p>
          ) : (
            <div className="space-y-3">
              {data.bookings.slice(0, 4).map((b) => (
                <div key={b.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{b.bookingReference}</p>
                    <p className="text-xs text-slate-500">
                      {b.startDate.slice(0, 10)} → {b.endDate.slice(0, 10)}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <StatusBadge status={b.status} />
                    <p className="text-xs font-semibold text-slate-700">
                      {currencies.length > 0 ? formatMoneyFromLkr(b.totalAmountLkr, displayCurrency, currencies) : `LKR ${b.totalAmountLkr}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900">Notifications</h2>
          </div>
          {data.notifications.length === 0 ? (
            <p className="text-sm text-slate-500">You are all caught up.</p>
          ) : (
            <div className="space-y-3">
              {data.notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50">
                  <p className="font-semibold text-sm text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
