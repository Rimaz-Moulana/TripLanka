import React from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { ShieldCheck, Heart, Award, Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

async function loadAboutPage() {
  const apiBase = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${apiBase}/api/v1/cms/public/pages/about`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data?.content as {
      eyebrow?: string;
      heading?: string;
      story?: string;
      stats?: Array<{ label: string; value: string }>;
    };
  } catch {
    return null;
  }
}

export default async function AboutPage() {
  const content = await loadAboutPage();
  const stats = content?.stats ?? [
    { label: 'Happy Travelers', value: '10,000+' },
    { label: 'Years Experience', value: '15+' },
    { label: 'Own Fleet & Guides', value: '50+' },
    { label: 'Custom Itineraries', value: '1,200+' },
  ];

  return (
    <main className="min-h-screen bg-white">
      <Navbar forceSolid />

      <section className="pt-32 pb-16 bg-slate-900 text-white text-center">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Our <span className="text-sky-300 italic">Story</span>
          </h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Crafting unforgettable memories in the heart of the Indian Ocean with our own fleet and local experts.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="rounded-3xl overflow-hidden shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1510672981848-a1c4f1cb5ccf?q=80&w=900&auto=format&fit=crop"
              alt="TripLanka Team"
              className="w-full h-auto"
            />
          </div>

          <div className="space-y-6">
            <span className="text-primary font-bold uppercase tracking-widest text-xs block">
              {content?.eyebrow || 'Established 2010 · Colombo, Sri Lanka'}
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">
              {content?.heading || 'Authentic Experiences, Personalized Chauffeur Service'}
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              {content?.story ||
                'TripLanka operates our own modern fleet of sedans, SUVs, luxury vehicles, and vans with SLTDA-trained English-speaking chauffeur guides.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="flex gap-3">
                <div className="bg-primary/10 p-3 rounded-2xl h-fit">
                  <Heart className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-bold mb-1">Local Hospitality</h4>
                  <p className="text-sm text-slate-500">Warm Sri Lankan care at every stop.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="bg-secondary/10 p-3 rounded-2xl h-fit">
                  <ShieldCheck className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <h4 className="font-bold mb-1">Direct Fleet Safety</h4>
                  <p className="text-sm text-slate-500">Company-owned, insured, regularly serviced vehicles.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#f8f5ef]">
        <div className="container mx-auto px-4 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div key={i} className="text-center p-8 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <p className="text-3xl md:text-4xl font-bold text-primary mb-2">{stat.value}</p>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-12">Why Travelers Trust TripLanka</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="space-y-3">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Award className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-lg font-bold">Licensed & Insured</h3>
              <p className="text-slate-500 text-sm">Registered with Sri Lanka Tourism Development Authority.</p>
            </div>
            <div className="space-y-3">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Users className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-lg font-bold">Dedicated Chauffeurs</h3>
              <p className="text-slate-500 text-sm">Multi-lingual, experienced local drivers with safety focus.</p>
            </div>
            <div className="space-y-3">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Heart className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-lg font-bold">Transparent Quotations</h3>
              <p className="text-slate-500 text-sm">Itemized multi-currency quotes with zero hidden fees.</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
