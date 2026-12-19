'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowDown, ArrowUp, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import type { DestinationItem } from '@/lib/types';

interface ActivityDraft {
  title: string;
  startTime: string;
  durationMinutes: number;
  description: string;
}

interface DayDraft {
  dayNumber: number;
  title: string;
  destinationId: string;
  accommodationName: string;
  restaurantSuggestions: string;
  estimatedDriveHours: number;
  activities: ActivityDraft[];
}

interface ItineraryRow {
  id: string;
  title: string;
  totalDays: number;
  status: string;
  shareToken?: string | null;
  isTemplate: boolean;
  days: Array<{ dayNumber: number; title: string; destination?: { name: string } | null }>;
}

function AdminItinerariesInner() {
  const params = useSearchParams();
  const [itineraries, setItineraries] = useState<ItineraryRow[]>([]);
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [requests, setRequests] = useState<Array<{ id: string; referenceNumber: string }>>([]);

  const [travelRequestId, setTravelRequestId] = useState(params.get('requestId') || '');
  const [title, setTitle] = useState('Custom Sri Lanka Cultural & Nature Tour');
  const [isTemplate, setIsTemplate] = useState(false);
  const [tourGuideName, setTourGuideName] = useState('');
  const [days, setDays] = useState<DayDraft[]>([
    {
      dayNumber: 1,
      title: 'Colombo Airport Arrival & Transfer to Kandy',
      destinationId: '',
      accommodationName: 'Earl’s Regency Kandy',
      restaurantSuggestions: 'Royal Bar & Hotel',
      estimatedDriveHours: 3.5,
      activities: [{ title: 'CMB Airport Meet & Greet', startTime: '09:00', durationMinutes: 45, description: 'Private chauffeur welcome' }],
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [its, dests, reqs] = await Promise.all([
      apiFetch<ItineraryRow[]>('/itineraries'),
      apiFetch<DestinationItem[]>('/destinations'),
      apiFetch<Array<{ id: string; referenceNumber: string }>>('/travel-requests'),
    ]);
    setItineraries(its.data ?? []);
    setDestinations(dests.data ?? []);
    setRequests(reqs.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const addDay = () => {
    setDays((prev) => [
      ...prev,
      {
        dayNumber: prev.length + 1,
        title: `Day ${prev.length + 1} Exploration`,
        destinationId: '',
        accommodationName: '',
        restaurantSuggestions: '',
        estimatedDriveHours: 2.5,
        activities: [{ title: 'Morning Sightseeing', startTime: '09:00', durationMinutes: 120, description: '' }],
      },
    ]);
  };

  const moveDay = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= days.length) return;
    const copy = [...days];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setDays(copy.map((d, i) => ({ ...d, dayNumber: i + 1 })));
  };

  const addActivity = (dayIdx: number) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              activities: [...d.activities, { title: 'New Activity', startTime: '14:00', durationMinutes: 90, description: '' }],
            }
          : d,
      ),
    );
  };

  const saveItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await apiFetch('/itineraries', {
        method: 'POST',
        body: JSON.stringify({
          travelRequestId: travelRequestId || null,
          title,
          isTemplate,
          totalDays: days.length,
          tourGuideName: tourGuideName || null,
          status: 'SHARED',
          days: days.map((d, idx) => ({
            dayNumber: idx + 1,
            title: d.title,
            destinationId: d.destinationId || null,
            accommodationName: d.accommodationName || null,
            restaurantSuggestions: d.restaurantSuggestions || null,
            estimatedDriveHours: Number(d.estimatedDriveHours) || null,
            activities: d.activities.map((a, aIdx) => ({
              title: a.title,
              startTime: a.startTime,
              durationMinutes: Number(a.durationMinutes) || 60,
              description: a.description || null,
              sortOrder: aIdx + 1,
            })),
          })),
        }),
      });
      setMsg('Itinerary created & shared successfully!');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const duplicateItinerary = async (id: string) => {
    await apiFetch(`/itineraries/${id}/duplicate`, { method: 'POST', body: JSON.stringify({}) });
    await load();
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sri Lanka Itinerary Builder</h1>
        <p className="text-sm text-slate-600">Build day-by-day plans, reorder days/activities, save templates, and share printable links.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={saveItinerary} className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <h2 className="text-lg font-bold">Create Itinerary</h2>
          {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Itinerary Title</label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Link to Travel Request (Optional)</label>
              <select
                value={travelRequestId}
                onChange={(e) => setTravelRequestId(e.target.value)}
                className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm"
              >
                <option value="">Standalone / Template</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>{r.referenceNumber}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Tour Guide / Chauffeur Name</label>
              <Input value={tourGuideName} onChange={(e) => setTourGuideName(e.target.value)} placeholder="e.g. Ruwan Bandara" />
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isTemplate} onChange={(e) => setIsTemplate(e.target.checked)} className="accent-primary" />
              Save as Reusable Itinerary Template
            </label>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase text-slate-500">Daily Schedule ({days.length} Days)</h3>
              <Button type="button" size="sm" variant="outline" onClick={addDay} className="gap-1 rounded-xl">
                <Plus className="w-4 h-4" /> Add Day
              </Button>
            </div>

            {days.map((day, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-primary">Day {day.dayNumber}</span>
                  <div className="flex items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" onClick={() => moveDay(idx, -1)}><ArrowUp className="w-4 h-4" /></Button>
                    <Button type="button" size="icon" variant="ghost" onClick={() => moveDay(idx, 1)}><ArrowDown className="w-4 h-4" /></Button>
                    {days.length > 1 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setDays(days.filter((_, i) => i !== idx).map((d, i) => ({ ...d, dayNumber: i + 1 })))}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    value={day.title}
                    onChange={(e) => setDays(days.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)))}
                    placeholder="Day title"
                  />
                  <select
                    value={day.destinationId}
                    onChange={(e) => setDays(days.map((d, i) => (i === idx ? { ...d, destinationId: e.target.value } : d)))}
                    className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Select Destination...</option>
                    {destinations.map((dest) => (
                      <option key={dest.id} value={dest.id}>{dest.name}</option>
                    ))}
                  </select>
                  <Input
                    value={day.accommodationName}
                    onChange={(e) => setDays(days.map((d, i) => (i === idx ? { ...d, accommodationName: e.target.value } : d)))}
                    placeholder="Hotel / Resort"
                  />
                  <Input
                    value={day.restaurantSuggestions}
                    onChange={(e) => setDays(days.map((d, i) => (i === idx ? { ...d, restaurantSuggestions: e.target.value } : d)))}
                    placeholder="Restaurant suggestions"
                  />
                </div>

                <div className="space-y-2 pl-3 border-l-2 border-primary/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Activities</span>
                    <button type="button" onClick={() => addActivity(idx)} className="text-xs text-primary font-semibold hover:underline">
                      + Add Activity
                    </button>
                  </div>
                  {day.activities.map((act, aIdx) => (
                    <div key={aIdx} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <Input
                        value={act.startTime}
                        onChange={(e) =>
                          setDays(
                            days.map((d, i) =>
                              i === idx
                                ? { ...d, activities: d.activities.map((a, j) => (j === aIdx ? { ...a, startTime: e.target.value } : a)) }
                                : d,
                            ),
                          )
                        }
                        placeholder="09:00"
                      />
                      <Input
                        className="sm:col-span-2"
                        value={act.title}
                        onChange={(e) =>
                          setDays(
                            days.map((d, i) =>
                              i === idx
                                ? { ...d, activities: d.activities.map((a, j) => (j === aIdx ? { ...a, title: e.target.value } : a)) }
                                : d,
                            ),
                          )
                        }
                        placeholder="Activity title"
                      />
                      <Input
                        type="number"
                        value={act.durationMinutes}
                        onChange={(e) =>
                          setDays(
                            days.map((d, i) =>
                              i === idx
                                ? { ...d, activities: d.activities.map((a, j) => (j === aIdx ? { ...a, durationMinutes: Number(e.target.value) } : a)) }
                                : d,
                            ),
                          )
                        }
                        placeholder="Mins"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <Button type="submit" disabled={saving} className="rounded-xl px-8">
            {saving ? 'Saving...' : 'Save & Publish Itinerary'}
          </Button>
        </form>

        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Saved Itineraries</h2>
          {itineraries.map((it) => (
            <div key={it.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{it.title}</h3>
                  <p className="text-xs text-slate-500">
                    {it.totalDays} Days {it.isTemplate ? '· Template' : ''}
                  </p>
                </div>
                <StatusBadge status={it.status} />
              </div>
              <div className="flex gap-2">
                {it.shareToken && (
                  <Link href={`/itinerary/${it.shareToken}`} target="_blank" className="flex-1">
                    <Button size="sm" variant="outline" className="w-full gap-1 rounded-xl text-xs">
                      Printable View <ExternalLink className="w-3 h-3" />
                    </Button>
                  </Link>
                )}
                <Button size="sm" variant="ghost" onClick={() => duplicateItinerary(it.id)} className="rounded-xl gap-1 text-xs">
                  <Copy className="w-3.5 h-3.5" /> Duplicate
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminItinerariesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-500">Loading itinerary builder...</div>}>
      <AdminItinerariesInner />
    </Suspense>
  );
}
