'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Calendar from 'lucide-react/icons/calendar';
import Users from 'lucide-react/icons/users';
import Briefcase from 'lucide-react/icons/briefcase';
import Map from 'lucide-react/icons/map';
import ArrowRight from 'lucide-react/icons/arrow-right';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/components/providers/AuthProvider';

const SearchForm = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    arrivalDate: '',
    travelers: '2',
    budget: '$1,000 - $2,500',
    interest: 'Cultural heritage',
  });

  const handlePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      arrival: formData.arrivalDate,
      travelers: formData.travelers,
      budget: formData.budget,
      interest: formData.interest,
    }).toString();
    if (user) {
      router.push(`/portal/requests/new?${qs}`);
    } else {
      router.push(`/register?next=${encodeURIComponent(`/portal/requests/new?${qs}`)}`);
    }
  };

  return (
    <div className="container mx-auto px-4 relative z-20 -mt-16">
      <form
        onSubmit={handlePlan}
        className="bg-white rounded-[2rem] shadow-2xl p-6 md:p-8 border border-slate-200"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 items-end">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Arrival Date
            </label>
            <Input
              type="date"
              value={formData.arrivalDate}
              onChange={(e) => setFormData({ ...formData, arrivalDate: e.target.value })}
              className="border border-slate-200 bg-slate-50 rounded-xl h-12"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-primary" /> Travelers
            </label>
            <Input
              type="number"
              min={1}
              value={formData.travelers}
              onChange={(e) => setFormData({ ...formData, travelers: e.target.value })}
              className="border border-slate-200 bg-slate-50 rounded-xl h-12"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-primary" /> Budget Range
            </label>
            <select
              value={formData.budget}
              onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50 rounded-xl h-12 px-3 text-sm outline-none"
            >
              <option>$500 - $1,000</option>
              <option>$1,000 - $2,500</option>
              <option>$2,500 - $5,000</option>
              <option>$5,000+ Luxury</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Map className="w-3.5 h-3.5 text-primary" /> Primary Interest
            </label>
            <select
              value={formData.interest}
              onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50 rounded-xl h-12 px-3 text-sm outline-none"
            >
              <option>Cultural heritage</option>
              <option>Wildlife</option>
              <option>Beaches</option>
              <option>Honeymoon packages</option>
              <option>Adventure</option>
              <option>Ayurveda and wellness</option>
            </select>
          </div>

          <div>
            <Button type="submit" className="w-full h-12 rounded-xl text-sm font-bold gap-2 shadow-md">
              Request Custom Quote <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SearchForm;
