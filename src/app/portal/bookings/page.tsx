'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';

interface BookingRow {
  id: string;
  bookingReference: string;
  status: string;
  startDate: string;
  endDate: string;
  pickupLocation?: string | null;
  totalAmountLkr: string;
  paidAmountLkr: string;
  travelerRating?: number | null;
  travelerFeedback?: string | null;
  itinerary?: { title: string; totalDays: number } | null;
  vehicleAssignments: Array<{ vehicle: { registrationNumber: string; brand: string; model: string; category: string } }>;
  driverAssignments: Array<{ driver: { fullName: string; phone: string } }>;
}

export default function TravelerBookingsPage() {
  const { currencies, displayCurrency } = usePlatform();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, { rating: number; feedback: string }>>({});

  const load = async () => {
    const res = await apiFetch<BookingRow[]>('/bookings');
    setBookings(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const submitReview = async (bookingId: string) => {
    const entry = feedbackMap[bookingId] || { rating: 5, feedback: '' };
    if (!entry.feedback.trim()) return;
    await apiFetch(`/bookings/${bookingId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(entry),
    });
    await load();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Trips & Payment History</h1>
        <p className="text-sm text-slate-600">View confirmed itineraries, assigned vehicle & driver, balances, and leave trip reviews.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border p-10 text-center text-slate-500 text-sm">No bookings yet.</div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const outstanding = Math.max(0, Number(b.totalAmountLkr) - Number(b.paidAmountLkr));
            return (
              <div key={b.id} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-bold text-slate-900">{b.bookingReference}</h2>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {b.startDate.slice(0, 10)} → {b.endDate.slice(0, 10)} · {b.itinerary?.title || 'Custom Sri Lanka Tour'}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-bold text-primary">
                      Total: {currencies.length > 0 ? formatMoneyFromLkr(b.totalAmountLkr, displayCurrency, currencies) : `Rs. ${b.totalAmountLkr}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      Paid: {currencies.length > 0 ? formatMoneyFromLkr(b.paidAmountLkr, displayCurrency, currencies) : `Rs. ${b.paidAmountLkr}`} ·
                      Balance: {currencies.length > 0 ? formatMoneyFromLkr(outstanding, displayCurrency, currencies) : `Rs. ${outstanding}`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-400 mb-1">Assigned Vehicle</p>
                    {b.vehicleAssignments[0] ? (
                      <p className="font-semibold text-slate-800">
                        {b.vehicleAssignments[0].vehicle.brand} {b.vehicleAssignments[0].vehicle.model} ({b.vehicleAssignments[0].vehicle.category}) · {b.vehicleAssignments[0].vehicle.registrationNumber}
                      </p>
                    ) : (
                      <p className="text-slate-500 text-xs">Vehicle assignment pending</p>
                    )}
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-400 mb-1">Assigned Driver</p>
                    {b.driverAssignments[0] ? (
                      <p className="font-semibold text-slate-800">
                        {b.driverAssignments[0].driver.fullName} · {b.driverAssignments[0].driver.phone}
                      </p>
                    ) : (
                      <p className="text-slate-500 text-xs">Driver assignment pending</p>
                    )}
                  </div>
                </div>

                {b.status === 'COMPLETED' && !b.travelerFeedback && (
                  <div className="p-4 rounded-2xl bg-[#f8f5ef] border border-slate-200 space-y-3">
                    <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-amber-500" /> Share Your Trip Review
                    </p>
                    <textarea
                      placeholder="How was your Sri Lanka journey with TripLanka?"
                      value={feedbackMap[b.id]?.feedback || ''}
                      onChange={(e) =>
                        setFeedbackMap({ ...feedbackMap, [b.id]: { rating: feedbackMap[b.id]?.rating ?? 5, feedback: e.target.value } })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                    />
                    <Button size="sm" onClick={() => submitReview(b.id)} className="rounded-xl">
                      Submit Feedback
                    </Button>
                  </div>
                )}

                {b.travelerFeedback && (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-900 text-xs">
                    Your review ({b.travelerRating}/5): &ldquo;{b.travelerFeedback}&rdquo;
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
