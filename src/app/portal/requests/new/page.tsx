'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import type { DestinationItem, FormDefinition } from '@/lib/types';
import { DynamicFormRenderer } from '@/components/metadata/DynamicFormRenderer';

function NewTravelRequestInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [formDef, setFormDef] = useState<FormDefinition | null>(null);
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [selectedDestIds, setSelectedDestIds] = useState<string[]>(() => {
    const d = params.get('destinationId');
    return d ? [d] : [];
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<FormDefinition>('/metadata/forms/travel_request_intake'),
      apiFetch<DestinationItem[]>('/destinations'),
    ]).then(([f, d]) => {
      setFormDef(f.data);
      setDestinations(d.data);
    });
  }, []);

  const defaultValues: Record<string, unknown> = {
    ...(params.get('arrival') ? { arrivalDate: params.get('arrival') } : {}),
    ...(params.get('travelers') ? { adultsCount: Number(params.get('travelers')) } : {}),
    ...(params.get('budget') ? { budgetRange: params.get('budget') } : {}),
    ...(params.get('interest') ? { travelInterests: [params.get('interest')] } : {}),
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    setError(null);
    try {
      const knownKeys = new Set([
        'arrivalDate',
        'departureDate',
        'arrivalAirport',
        'arrivalFlightNumber',
        'adultsCount',
        'childrenCount',
        'preferredVehicleType',
        'accommodationPref',
        'budgetRange',
        'travelInterests',
        'specialRequirements',
        'additionalNotes',
      ]);
      const customFields: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(values)) {
        if (!knownKeys.has(k)) customFields[k] = v;
      }

      await apiFetch('/travel-requests', {
        method: 'POST',
        body: JSON.stringify({
          tourPackageId: params.get('packageId') || undefined,
          arrivalDate: values.arrivalDate,
          departureDate: values.departureDate,
          arrivalAirport: values.arrivalAirport || 'CMB - Bandaranaike International Airport',
          arrivalFlightNumber: values.arrivalFlightNumber || undefined,
          adultsCount: Number(values.adultsCount) || 2,
          childrenCount: Number(values.childrenCount) || 0,
          preferredVehicleType: values.preferredVehicleType || undefined,
          accommodationPref: values.accommodationPref || undefined,
          budgetRange: values.budgetRange || undefined,
          travelInterests: Array.isArray(values.travelInterests) ? values.travelInterests : [],
          specialRequirements: values.specialRequirements || undefined,
          additionalNotes: values.additionalNotes || undefined,
          destinationIds: selectedDestIds,
          customFields,
        }),
      });
      router.push('/portal/requests');
    } catch (err) {
      setError((err as Error).message || 'Could not submit travel request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Submit Custom Travel Request</h1>
        <p className="text-sm text-slate-600">
          Dynamically configured intake form—tell us your dates, interests, and preferred Sri Lankan destinations.
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm">
        {!formDef ? (
          <p className="text-sm text-slate-500">Loading dynamic form configuration...</p>
        ) : (
          <DynamicFormRenderer
            formDef={formDef}
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            isSubmitting={submitting}
            extraContent={
              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold text-slate-700 block">Preferred Sri Lanka Destinations</label>
                <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                  {destinations.map((dest) => {
                    const selected = selectedDestIds.includes(dest.id);
                    return (
                      <button
                        type="button"
                        key={dest.id}
                        onClick={() =>
                          setSelectedDestIds((prev) =>
                            selected ? prev.filter((id) => id !== dest.id) : [...prev, dest.id],
                          )
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-secondary text-white border-secondary'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-secondary/60'
                        }`}
                      >
                        {dest.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}

export default function NewTravelRequestPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-500">Loading...</div>}>
      <NewTravelRequestInner />
    </Suspense>
  );
}
