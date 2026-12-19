'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Printer, MapPin, Clock, Bed, Utensils, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

interface SharedItinerary {
  id: string;
  title: string;
  totalDays: number;
  startDate?: string | null;
  endDate?: string | null;
  estimatedDistanceKm?: number | null;
  tourGuideName?: string | null;
  notes?: string | null;
  days: Array<{
    id: string;
    dayNumber: number;
    title: string;
    accommodationName?: string | null;
    restaurantSuggestions?: string | null;
    transportNotes?: string | null;
    estimatedDriveHours?: string | number | null;
    estimatedDistanceKm?: number | null;
    destination?: { name: string } | null;
    activities: Array<{
      id: string;
      title: string;
      description?: string | null;
      startTime?: string | null;
      durationMinutes?: number | null;
    }>;
  }>;
}

export default function SharedItineraryPage() {
  const params = useParams();
  const [itinerary, setItinerary] = useState<SharedItinerary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<SharedItinerary>(`/itineraries/shared/${String(params.shareToken)}`)
      .then((res) => setItinerary(res.data))
      .catch(() => setItinerary(null))
      .finally(() => setLoading(false));
  }, [params.shareToken]);

  if (loading) return <div className="p-16 text-center text-slate-500">Loading itinerary...</div>;
  if (!itinerary) return <div className="p-16 text-center text-slate-600">Shared itinerary not found.</div>;

  return (
    <div className="min-h-screen bg-[#f8f5ef] py-10 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-lg border border-slate-200 p-8 md:p-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">TripLanka Curated Sri Lanka Itinerary</p>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">{itinerary.title}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {itinerary.totalDays} Days
              {itinerary.estimatedDistanceKm ? ` · ~${itinerary.estimatedDistanceKm} km` : ''}
              {itinerary.tourGuideName ? ` · Guide: ${itinerary.tourGuideName}` : ''}
            </p>
          </div>
          <Button onClick={() => window.print()} variant="outline" className="gap-2 rounded-xl no-print">
            <Printer className="w-4 h-4" /> Print / Save PDF
          </Button>
        </div>

        <div className="space-y-6">
          {itinerary.days.map((day) => (
            <div key={day.id} className="rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">Day {day.dayNumber}</span>
                  <h2 className="text-xl font-bold text-slate-900">{day.title}</h2>
                </div>
                {day.destination && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary">
                    <MapPin className="w-3.5 h-3.5" /> {day.destination.name}
                  </span>
                )}
              </div>

              {day.activities.length > 0 && (
                <div className="space-y-2 pl-2 border-l-2 border-primary/20">
                  {day.activities.map((act) => (
                    <div key={act.id} className="pl-4 py-1">
                      <div className="flex items-center gap-3 text-sm font-semibold text-slate-800">
                        {act.startTime && (
                          <span className="text-xs text-primary font-mono bg-primary/5 px-2 py-0.5 rounded">
                            {act.startTime}
                          </span>
                        )}
                        <span>{act.title}</span>
                        {act.durationMinutes && (
                          <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {act.durationMinutes} min
                          </span>
                        )}
                      </div>
                      {act.description && <p className="text-xs text-slate-600 mt-0.5">{act.description}</p>}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t text-xs text-slate-600">
                {day.accommodationName && (
                  <div className="flex items-center gap-1.5">
                    <Bed className="w-3.5 h-3.5 text-primary" /> Stay: {day.accommodationName}
                  </div>
                )}
                {day.restaurantSuggestions && (
                  <div className="flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-secondary" /> Dining: {day.restaurantSuggestions}
                  </div>
                )}
                {(day.estimatedDriveHours || day.transportNotes) && (
                  <div className="flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-slate-500" />{' '}
                    {day.estimatedDriveHours ? `${day.estimatedDriveHours}h drive` : day.transportNotes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
