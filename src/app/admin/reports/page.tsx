'use client';

import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ReportDef {
  id: string;
  key: string;
  name: string;
  category: string;
  columns: string[];
}

export default function AdminReportsPage() {
  const [defs, setDefs] = useState<ReportDef[]>([]);
  const [selectedKey, setSelectedKey] = useState('booking_statistics');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [csv, setCsv] = useState('');

  useEffect(() => {
    apiFetch<ReportDef[]>('/metadata/reports').then((res) => {
      const list = (res.data ?? []).filter((d) => Boolean(d));
      setDefs(list);
      if (list[0]) setSelectedKey(list[0].key);
    });
  }, []);

  const runReport = async (key = selectedKey) => {
    const qs = new URLSearchParams();
    if (startDate) qs.set('startDate', startDate);
    if (endDate) qs.set('endDate', endDate);
    const res = await apiFetch<{ rows: Record<string, unknown>[]; csv: string }>(`/reports/${key}?${qs.toString()}`);
    setRows(res.data.rows ?? []);
    setCsv(res.data.csv ?? '');
  };

  useEffect(() => {
    if (selectedKey) runReport(selectedKey);
  }, [selectedKey]);

  const downloadCsv = () => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = rows[0] ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Configurable Reports & Analytics</h1>
          <p className="text-sm text-slate-600">Metadata-defined reports with date filters, CSV export, and printable PDF layout.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadCsv} disabled={!csv} className="rounded-xl gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </Button>
          <Button variant="outline" onClick={() => window.print()} className="rounded-xl gap-2">
            <Printer className="w-4 h-4" /> Print / PDF
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-4 flex flex-wrap gap-3 items-end no-print">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-500">Report</label>
          <select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} className="h-10 rounded-md border px-3 text-sm min-w-[220px]">
            {defs.map((d) => <option key={d.key} value={d.key}>{d.name} ({d.category})</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-500">Start Date</label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-44" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-500">End Date</label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-44" />
        </div>
        <Button onClick={() => runReport()} className="rounded-xl">Run Report</Button>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No records match the current filters.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-400 border-b bg-slate-50">
                {columns.map((c) => <th key={c} className="p-3.5">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  {columns.map((c) => <td key={c} className="p-3.5 text-slate-700">{String(r[c] ?? '')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
