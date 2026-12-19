'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PlusCircle, MessageSquare, ExternalLink } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface TravelRequestRow {
  id: string;
  referenceNumber: string;
  status: string;
  arrivalDate: string;
  departureDate: string;
  travelDurationDays: number;
  travelersCount: number;
  budgetRange?: string | null;
  preferredVehicleType?: string | null;
  destinations: Array<{ destination: { name: string } }>;
  itineraries?: Array<{ id: string; title: string; shareToken?: string | null }>;
}

interface RequestDetail extends TravelRequestRow {
  comments: Array<{ id: string; body: string; createdAt: string; author: { firstName: string; lastName: string } }>;
  itineraries: Array<{ id: string; title: string; shareToken?: string | null; totalDays: number }>;
}

export default function TravelerRequestsPage() {
  const [requests, setRequests] = useState<TravelRequestRow[]>([]);
  const [selected, setSelected] = useState<RequestDetail | null>(null);
  const [commentText, setCommentText] = useState('');

  const loadList = async () => {
    const res = await apiFetch<TravelRequestRow[]>('/travel-requests');
    setRequests(res.data ?? []);
  };

  useEffect(() => {
    loadList();
  }, []);

  const openDetail = async (id: string) => {
    const res = await apiFetch<RequestDetail>(`/travel-requests/${id}`);
    setSelected(res.data);
  };

  const sendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !commentText.trim()) return;
    await apiFetch(`/travel-requests/${selected.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: commentText, isInternal: false }),
    });
    setCommentText('');
    await openDetail(selected.id);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Travel Requests</h1>
          <p className="text-sm text-slate-600">Review status updates, shared itineraries, and communicate with your travel manager.</p>
        </div>
        <Link href="/portal/requests/new">
          <Button className="rounded-xl gap-2"><PlusCircle className="w-4 h-4" /> New Request</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {requests.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border text-sm text-slate-500">No travel requests submitted yet.</div>
          ) : (
            requests.map((r) => (
              <button
                key={r.id}
                onClick={() => openDetail(r.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all bg-white ${
                  selected?.id === r.id ? 'border-primary ring-2 ring-primary/15' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-bold text-sm text-slate-900">{r.referenceNumber}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {r.arrivalDate.slice(0, 10)} → {r.departureDate.slice(0, 10)} ({r.travelDurationDays}d)
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {r.travelersCount} travelers · {r.preferredVehicleType || 'Standard'}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-2">
          {!selected ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Select a travel request to view details, itinerary links, and messages.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selected.referenceNumber}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selected.arrivalDate.slice(0, 10)} to {selected.departureDate.slice(0, 10)} · {selected.travelersCount} Travelers
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              {selected.destinations.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400 mb-2">Destinations</p>
                  <div className="flex flex-wrap gap-2">
                    {selected.destinations.map((d, i) => (
                      <span key={i} className="px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700">
                        {d.destination.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.itineraries && selected.itineraries.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400 mb-2">Prepared Itineraries</p>
                  <div className="space-y-2">
                    {selected.itineraries.map((it) => (
                      <div key={it.id} className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/15">
                        <span className="text-sm font-semibold text-slate-800">{it.title} ({it.totalDays} days)</span>
                        {it.shareToken && (
                          <Link href={`/itinerary/${it.shareToken}`} target="_blank">
                            <Button size="sm" variant="outline" className="gap-1.5 rounded-lg">
                              View / Print <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-2 border-t">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" /> Communication & Updates
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selected.comments.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-slate-700">{c.author.firstName} {c.author.lastName}</span>
                        <span>{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-700">{c.body}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendComment} className="flex gap-2">
                  <Input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Send a message to your travel manager..."
                    className="rounded-xl"
                  />
                  <Button type="submit" className="rounded-xl">Send</Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
