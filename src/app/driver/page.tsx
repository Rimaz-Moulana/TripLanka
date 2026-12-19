'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Car, CheckCircle2, Compass, LogOut, MapPin, Phone, Play } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/metadata/StatusBadge';
import { useAuth } from '@/components/providers/AuthProvider';

interface DriverPortalData {
  id: string;
  fullName: string;
  licenseNumber: string;
  phone: string;
  assignments: Array<{
    id: string;
    status: string;
    startDate: string;
    endDate: string;
    pickupLocation?: string | null;
    driverNotes?: string | null;
    booking: {
      id: string;
      bookingReference: string;
      status: string;
      pickupLocation?: string | null;
      traveler: { user: { firstName: string; lastName: string; phone?: string | null; country?: string | null } };
      vehicleAssignments: Array<{ vehicle: { registrationNumber: string; brand: string; model: string } }>;
      itinerary?: {
        title: string;
        days: Array<{
          dayNumber: number;
          title: string;
          destination?: { name: string } | null;
          activities: Array<{ title: string; startTime?: string | null }>;
        }>;
      } | null;
    };
  }>;
}

export default function DriverPortalPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DriverPortalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiFetch<DriverPortalData>('/drivers/portal/me');
      setData(res.data);
    } catch (err) {
      setError((err as Error).message || 'Could not load driver portal');
    }
  };

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login?next=/driver');
      return;
    }
    if (user) load();
  }, [isLoading, user, router]);

  const updateTripStatus = async (assignmentId: string, status: 'ACCEPTED' | 'ON_TRIP' | 'COMPLETED') => {
    setBusyId(assignmentId);
    try {
      await apiFetch(`/drivers/portal/assignments/${assignmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading || !user) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading Driver Portal...</div>;

  return (
    <div className="min-h-screen bg-[#f8f5ef]">
      <header className="bg-slate-900 text-white px-4 py-4 flex items-center justify-between sticky top-0 z-30">
        <Link href="/" className="flex items-center gap-2 font-black text-lg">
          <Compass className="w-5 h-5 text-sky-400" />
          <span>TRIPLANKA DRIVER</span>
        </Link>
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await logout();
            router.push('/login');
          }}
          className="text-white hover:bg-white/10 gap-1.5"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </Button>
      </header>

      <main className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        {error && <div className="p-4 rounded-2xl bg-red-50 text-red-700 text-sm">{error}</div>}

        {data && (
          <>
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{data.fullName}</h1>
                <p className="text-xs text-slate-500">License: {data.licenseNumber} · {data.phone}</p>
              </div>
              <a href="tel:+94771000003">
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5">
                  <Phone className="w-4 h-4" /> Call Travel Manager
                </Button>
              </a>
            </div>

            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-800">Assigned Trips ({data.assignments.length})</h2>
              {data.assignments.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border">No active trip assignments.</div>
              ) : (
                data.assignments.map((a) => (
                  <div key={a.id} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3 border-b pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg text-slate-900">{a.booking.bookingReference}</span>
                          <StatusBadge status={a.status} />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {a.startDate.slice(0, 10)} → {a.endDate.slice(0, 10)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="p-3 rounded-xl bg-slate-50">
                        <p className="text-[11px] font-bold uppercase text-slate-400">Traveler</p>
                        <p className="font-semibold text-slate-800">
                          {a.booking.traveler.user.firstName} {a.booking.traveler.user.lastName} ({a.booking.traveler.user.country || 'International'})
                        </p>
                        <p className="text-xs text-slate-600">{a.booking.traveler.user.phone || 'Contact via manager'}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50">
                        <p className="text-[11px] font-bold uppercase text-slate-400">Pickup & Vehicle</p>
                        <p className="font-semibold text-slate-800 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-primary" /> {a.pickupLocation || a.booking.pickupLocation || 'Colombo Airport (CMB)'}
                        </p>
                        {a.booking.vehicleAssignments[0] && (
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <Car className="w-3.5 h-3.5" /> {a.booking.vehicleAssignments[0].vehicle.brand}{' '}
                            {a.booking.vehicleAssignments[0].vehicle.model} ({a.booking.vehicleAssignments[0].vehicle.registrationNumber})
                          </p>
                        )}
                      </div>
                    </div>

                    {a.booking.itinerary && (
                      <div className="space-y-2 border-t pt-3">
                        <p className="text-xs font-bold uppercase text-slate-400">Daily Itinerary: {a.booking.itinerary.title}</p>
                        <div className="space-y-2">
                          {a.booking.itinerary.days.map((d) => (
                            <div key={d.dayNumber} className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
                              <p className="font-bold text-slate-800">
                                Day {d.dayNumber}: {d.title} {d.destination ? `(${d.destination.name})` : ''}
                              </p>
                              {d.activities.map((act, idx) => (
                                <p key={idx} className="text-slate-600">• {act.startTime ? `${act.startTime} - ` : ''}{act.title}</p>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2">
                      {a.status === 'ASSIGNED' && (
                        <Button disabled={busyId === a.id} onClick={() => updateTripStatus(a.id, 'ACCEPTED')} className="flex-1 rounded-xl">
                          Accept Assignment
                        </Button>
                      )}
                      {['ASSIGNED', 'ACCEPTED'].includes(a.status) && (
                        <Button
                          disabled={busyId === a.id}
                          onClick={() => updateTripStatus(a.id, 'ON_TRIP')}
                          className="flex-1 rounded-xl bg-primary gap-1.5"
                        >
                          <Play className="w-4 h-4" /> Start Trip
                        </Button>
                      )}
                      {a.status === 'ON_TRIP' && (
                        <Button
                          disabled={busyId === a.id}
                          onClick={() => updateTripStatus(a.id, 'COMPLETED')}
                          className="flex-1 rounded-xl bg-secondary hover:bg-secondary/90 gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Complete Trip
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
