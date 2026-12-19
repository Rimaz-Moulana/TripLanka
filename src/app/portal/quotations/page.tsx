'use client';

import React, { useEffect, useState } from 'react';
import { Check, X, Printer } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import { formatMoneyDirect } from '@/lib/currency';

interface QuotationRow {
  id: string;
  quotationNumber: string;
  status: string;
  currencyCode: string;
  subtotalAmount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  totalAmountLkr: string;
  validUntil?: string | null;
  notes?: string | null;
  travelRequest: { referenceNumber: string };
  items: Array<{ id: string; category: string; title: string; quantity: string; unitPrice: string; totalPrice: string }>;
  booking?: { id: string; bookingReference: string; status: string } | null;
}

export default function TravelerQuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const res = await apiFetch<QuotationRow[]>('/quotations');
    setQuotations(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const respond = async (id: string, action: 'ACCEPT' | 'REJECT') => {
    setBusyId(id);
    try {
      await apiFetch(`/quotations/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quotations</h1>
        <p className="text-sm text-slate-600">Review itemized cost breakdowns and approve quotations to confirm your trip.</p>
      </div>

      {quotations.length === 0 ? (
        <div className="bg-white rounded-2xl border p-10 text-center text-slate-500 text-sm">
          No quotations sent yet.
        </div>
      ) : (
        <div className="space-y-6">
          {quotations.map((q) => (
            <div key={q.id} className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-slate-900">{q.quotationNumber}</h2>
                    <StatusBadge status={q.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Request: {q.travelRequest.referenceNumber} · Base Value: Rs. {Number(q.totalAmountLkr).toLocaleString()} LKR
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase text-slate-400 font-bold">Total Estimate</p>
                  <p className="text-2xl font-bold text-primary">{formatMoneyDirect(q.totalAmount, q.currencyCode)}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase text-slate-400 border-b">
                      <th className="py-2">Category</th>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Unit Price</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {q.items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="py-2.5 font-medium text-xs text-slate-500">{item.category}</td>
                        <td className="py-2.5 font-medium text-slate-800">{item.title}</td>
                        <td className="py-2.5 text-right">{Number(item.quantity)}</td>
                        <td className="py-2.5 text-right">{formatMoneyDirect(item.unitPrice, q.currencyCode)}</td>
                        <td className="py-2.5 text-right font-semibold">{formatMoneyDirect(item.totalPrice, q.currencyCode)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5 rounded-xl no-print">
                  <Printer className="w-4 h-4" /> Print Quotation
                </Button>

                {['SENT', 'VIEWED'].includes(q.status) && (
                  <div className="flex gap-2 no-print">
                    <Button
                      variant="outline"
                      disabled={busyId === q.id}
                      onClick={() => respond(q.id, 'REJECT')}
                      className="rounded-xl text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <X className="w-4 h-4" /> Decline
                    </Button>
                    <Button
                      disabled={busyId === q.id}
                      onClick={() => respond(q.id, 'ACCEPT')}
                      className="rounded-xl bg-secondary hover:bg-secondary/90 gap-1"
                    >
                      <Check className="w-4 h-4" /> Approve Quotation
                    </Button>
                  </div>
                )}

                {q.booking && (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full">
                    Booking Created: {q.booking.bookingReference} ({q.booking.status})
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
