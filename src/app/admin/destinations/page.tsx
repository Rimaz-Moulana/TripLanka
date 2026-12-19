'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { DestinationItem, TourPackageItem } from '@/lib/types';

export default function AdminDestinationsPage() {
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [packages, setPackages] = useState<TourPackageItem[]>([]);
  const [destForm, setDestForm] = useState({ name: '', slug: '', province: '', region: '', summary: '', description: '', imageUrl: '/images/sigiriya.png', bestSeason: 'Dec - Apr' });
  const [pkgForm, setPkgForm] = useState({ title: '', slug: '', category: 'Culture', durationDays: '5', durationLabel: '5 Days / 4 Nights', basePriceUsd: '650', basePriceLkr: '195000', imageUrl: '/images/kandy.png', summary: '', description: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [d, p] = await Promise.all([
      apiFetch<DestinationItem[]>('/destinations?all=true'),
      apiFetch<TourPackageItem[]>('/destinations/packages?all=true'),
    ]);
    setDestinations(d.data ?? []);
    setPackages(p.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveDest = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/destinations', { method: 'POST', body: JSON.stringify(destForm) });
    setMsg(`Destination "${destForm.name}" saved.`);
    setDestForm({ name: '', slug: '', province: '', region: '', summary: '', description: '', imageUrl: '/images/sigiriya.png', bestSeason: 'Dec - Apr' });
    await load();
  };

  const savePkg = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/destinations/packages', {
      method: 'POST',
      body: JSON.stringify({
        ...pkgForm,
        durationDays: Number(pkgForm.durationDays),
        basePriceUsd: Number(pkgForm.basePriceUsd),
        basePriceLkr: Number(pkgForm.basePriceLkr),
      }),
    });
    setMsg(`Tour package "${pkgForm.title}" saved.`);
    setPkgForm({ title: '', slug: '', category: 'Culture', durationDays: '5', durationLabel: '5 Days / 4 Nights', basePriceUsd: '650', basePriceLkr: '195000', imageUrl: '/images/kandy.png', summary: '', description: '' });
    await load();
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sri Lanka Destinations & Tour Packages</h1>
        <p className="text-sm text-slate-600">Changes published here appear immediately on the public website and itinerary builder.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={saveDest} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Add / Update Destination</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Name (e.g. Ella)" value={destForm.name} onChange={(e) => setDestForm({ ...destForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} />
            <Input required placeholder="Slug" value={destForm.slug} onChange={(e) => setDestForm({ ...destForm, slug: e.target.value })} />
            <Input placeholder="Province" value={destForm.province} onChange={(e) => setDestForm({ ...destForm, province: e.target.value })} />
            <Input placeholder="Region" value={destForm.region} onChange={(e) => setDestForm({ ...destForm, region: e.target.value })} />
            <Input placeholder="Image URL" value={destForm.imageUrl} onChange={(e) => setDestForm({ ...destForm, imageUrl: e.target.value })} />
            <Input placeholder="Best Season" value={destForm.bestSeason} onChange={(e) => setDestForm({ ...destForm, bestSeason: e.target.value })} />
          </div>
          <Input required placeholder="Short summary" value={destForm.summary} onChange={(e) => setDestForm({ ...destForm, summary: e.target.value })} />
          <textarea required placeholder="Full description" value={destForm.description} onChange={(e) => setDestForm({ ...destForm, description: e.target.value })} className="w-full rounded-xl border p-3 text-sm" />
          <Button type="submit" className="rounded-xl">Save Destination</Button>
        </form>

        <form onSubmit={savePkg} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Add / Update Tour Package</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Title" value={pkgForm.title} onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} />
            <Input required placeholder="Slug" value={pkgForm.slug} onChange={(e) => setPkgForm({ ...pkgForm, slug: e.target.value })} />
            <select value={pkgForm.category} onChange={(e) => setPkgForm({ ...pkgForm, category: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['Beach', 'Culture', 'Wildlife', 'Honeymoon', 'Adventure'].map((c) => <option key={c}>{c}</option>)}
            </select>
            <Input required placeholder="Duration Label" value={pkgForm.durationLabel} onChange={(e) => setPkgForm({ ...pkgForm, durationLabel: e.target.value })} />
            <Input type="number" required placeholder="Price USD" value={pkgForm.basePriceUsd} onChange={(e) => setPkgForm({ ...pkgForm, basePriceUsd: e.target.value })} />
            <Input type="number" required placeholder="Price LKR" value={pkgForm.basePriceLkr} onChange={(e) => setPkgForm({ ...pkgForm, basePriceLkr: e.target.value })} />
          </div>
          <Input required placeholder="Short summary" value={pkgForm.summary} onChange={(e) => setPkgForm({ ...pkgForm, summary: e.target.value })} />
          <textarea required placeholder="Detailed description" value={pkgForm.description} onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })} className="w-full rounded-xl border p-3 text-sm" />
          <Button type="submit" variant="secondary" className="rounded-xl">Save Tour Package</Button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <h3 className="font-bold">Destinations ({destinations.length})</h3>
          <div className="divide-y max-h-80 overflow-y-auto text-sm">
            {destinations.map((d) => (
              <div key={d.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.region} · {d.province}</p>
                </div>
                <span className="text-xs text-slate-400">{d.bestSeason}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <h3 className="font-bold">Tour Packages ({packages.length})</h3>
          <div className="divide-y max-h-80 overflow-y-auto text-sm">
            {packages.map((p) => (
              <div key={p.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-xs text-slate-500">{p.category} · {p.durationLabel}</p>
                </div>
                <span className="font-bold text-primary">${Number(p.basePriceUsd)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
