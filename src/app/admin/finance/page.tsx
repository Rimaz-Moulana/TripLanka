'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMoneyDirect } from '@/lib/currency';
import { usePlatform } from '@/components/providers/PlatformProvider';

interface PaymentRow {
  id: string;
  receiptNumber: string;
  paymentType: string;
  paymentMethod: string;
  amount: string;
  currencyCode: string;
  amountLkr: string;
  paidAt: string;
  booking: { bookingReference: string };
}

interface ExpenseRow {
  id: string;
  title: string;
  category: string;
  amountLkr: string;
  expenseDate: string;
}

export default function AdminFinancePage() {
  const { currencies, refreshBootstrap } = usePlatform();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [bookings, setBookings] = useState<Array<{ id: string; bookingReference: string }>>([]);

  const [payForm, setPayForm] = useState({ bookingId: '', paymentType: 'ADVANCE', paymentMethod: 'BANK_TRANSFER', amount: '500', currencyCode: 'USD', referenceNo: '' });
  const [expForm, setExpForm] = useState({ category: 'FUEL', title: '', amount: '15000', currencyCode: 'LKR' });
  const [rateEdits, setRateEdits] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [p, ex, bk] = await Promise.all([
      apiFetch<PaymentRow[]>('/payments'),
      apiFetch<ExpenseRow[]>('/expenses'),
      apiFetch<Array<{ id: string; bookingReference: string }>>('/bookings'),
    ]);
    setPayments(p.data ?? []);
    setExpenses(ex.data ?? []);
    setBookings(bk.data ?? []);
    if (!payForm.bookingId && bk.data?.[0]) setPayForm((prev) => ({ ...prev, bookingId: bk.data[0].id }));
  };

  useEffect(() => {
    load();
  }, []);

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/payments', { method: 'POST', body: JSON.stringify(payForm) });
    setMsg('Payment recorded and booking paid balance updated.');
    await load();
  };

  const recordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/expenses', { method: 'POST', body: JSON.stringify(expForm) });
    setMsg('Expense recorded.');
    setExpForm({ ...expForm, title: '' });
    await load();
  };

  const updateRate = async (code: string) => {
    const rate = Number(rateEdits[code]);
    if (!rate) return;
    await apiFetch(`/settings/currencies/${code}/rate`, { method: 'PUT', body: JSON.stringify({ rateToLkr: rate }) });
    setMsg(`Updated ${code} → LKR exchange rate.`);
    await refreshBootstrap();
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Finance, Payments & Currencies</h1>
        <p className="text-sm text-slate-600">Operational base currency: LKR. Track booking payments, expenses, and exchange rates.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={recordPayment} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Record Booking Payment</h2>
          <select value={payForm.bookingId} onChange={(e) => setPayForm({ ...payForm, bookingId: e.target.value })} className="w-full h-10 rounded-md border px-3 text-sm">
            {bookings.map((b) => <option key={b.id} value={b.id}>{b.bookingReference}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select value={payForm.paymentType} onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['ADVANCE', 'BALANCE', 'FULL'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <select value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['BANK_TRANSFER', 'CARD_OFFLINE', 'CASH'].map((m) => <option key={m}>{m}</option>)}
            </select>
            <Input type="number" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} placeholder="Amount" />
            <select value={payForm.currencyCode} onChange={(e) => setPayForm({ ...payForm, currencyCode: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['USD', 'LKR', 'EUR', 'GBP', 'AUD'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <Input placeholder="Bank Wire / Receipt Ref" value={payForm.referenceNo} onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })} />
          <Button type="submit" className="rounded-xl">Record Payment</Button>
        </form>

        <form onSubmit={recordExpense} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Record Expense</h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['VEHICLE', 'DRIVER', 'ACCOMMODATION', 'FUEL', 'TOLL', 'OPERATIONAL'].map((c) => <option key={c}>{c}</option>)}
            </select>
            <Input type="number" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} placeholder="Amount" />
          </div>
          <Input required placeholder="Expense Title (e.g. Southern Expressway Tolls + Diesel)" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
          <Button type="submit" variant="secondary" className="rounded-xl">Record Expense</Button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border p-6 space-y-3">
        <h2 className="font-bold">Exchange Rates (to 1 LKR base)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {currencies.filter((c) => !c.isBase).map((c) => (
            <div key={c.code} className="p-3 rounded-xl border bg-slate-50 flex items-center gap-2">
              <span className="font-bold text-sm w-12">{c.code}</span>
              <Input
                type="number"
                step="0.01"
                defaultValue={String(c.exchangeRates?.[0]?.rateToLkr ?? '')}
                onChange={(e) => setRateEdits({ ...rateEdits, [c.code]: e.target.value })}
                className="h-8 bg-white text-xs"
              />
              <Button size="sm" variant="outline" onClick={() => updateRate(c.code)} className="h-8 text-xs">Save</Button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <h3 className="font-bold">Payment Ledger ({payments.length})</h3>
          <div className="divide-y max-h-72 overflow-y-auto text-sm">
            {payments.map((p) => (
              <div key={p.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-semibold">{p.receiptNumber} · {p.booking.bookingReference}</p>
                  <p className="text-xs text-slate-500">{p.paymentType} · {p.paymentMethod}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-700">{formatMoneyDirect(p.amount, p.currencyCode)}</p>
                  <p className="text-xs text-slate-400">Rs. {Number(p.amountLkr).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <h3 className="font-bold">Expenses ({expenses.length})</h3>
          <div className="divide-y max-h-72 overflow-y-auto text-sm">
            {expenses.map((ex) => (
              <div key={ex.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-semibold">{ex.title}</p>
                  <p className="text-xs text-slate-500">{ex.category} · {ex.expenseDate.slice(0, 10)}</p>
                </div>
                <p className="font-bold text-rose-700">Rs. {Number(ex.amountLkr).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
