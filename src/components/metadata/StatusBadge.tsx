'use client';

import React from 'react';
import { cn } from '@/lib/utils';

const COLOR_MAP: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  SUBMITTED: 'bg-sky-50 text-sky-700 border-sky-200',
  UNDER_REVIEW: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  PLANNING: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  QUOTATION_SENT: 'bg-amber-50 text-amber-700 border-amber-200',
  SENT: 'bg-amber-50 text-amber-700 border-amber-200',
  VIEWED: 'bg-blue-50 text-blue-700 border-blue-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  IN_PROGRESS: 'bg-teal-50 text-teal-700 border-teal-200',
  ON_TRIP: 'bg-teal-100 text-teal-800 border-teal-300',
  COMPLETED: 'bg-green-100 text-green-800 border-green-300',
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ASSIGNED: 'bg-blue-50 text-blue-700 border-blue-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  ON_HOLD: 'bg-orange-50 text-orange-700 border-orange-200',
  UNDER_MAINTENANCE: 'bg-orange-50 text-orange-700 border-orange-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  INACTIVE: 'bg-slate-100 text-slate-500 border-slate-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = (status || '').toUpperCase();
  const style = COLOR_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wide',
        style,
        className,
      )}
    >
      {key.replace(/_/g, ' ')}
    </span>
  );
}
