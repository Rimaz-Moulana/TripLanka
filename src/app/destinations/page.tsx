'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { MapPin, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import type { DestinationItem } from '@/lib/types';

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);

  useEffect(() => {
    apiFetch<DestinationItem[]>('/destinations')
      .then((res) => setDestinations(res.data))
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen bg-[#f8f5ef]">
      <Navbar forceSolid />

      <section className="pt-32 pb-14 bg-slate-900 text-white text-center">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Sri Lanka <span className="text-sky-300 italic">Destinations</span>
          </h1>
          <p className="text-slate-300 max-w-2xl mx-auto">
            Explore cultural kingdoms, misty highlands, wildlife reserves, and golden coastlines across the island.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {destinations.map((dest) => (
            <div key={dest.id} id={dest.slug} className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm flex flex-col">
              <div className="relative h-56">
                <Image src={dest.imageUrl} alt={dest.name} fill className="object-cover" />
                {dest.bestSeason && (
                  <Badge className="absolute top-4 right-4 bg-white/95 text-slate-800 border-0">
                    Best: {dest.bestSeason}
                  </Badge>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary mb-1">
                  <MapPin className="w-3.5 h-3.5" /> {dest.region || dest.province || 'Sri Lanka'}
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">{dest.name}</h2>
                <p className="text-sm text-slate-600 mb-4 flex-1">{dest.description}</p>
                {Array.isArray(dest.highlights) && dest.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {dest.highlights.slice(0, 4).map((h, i) => (
                      <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-primary" /> {h}
                      </span>
                    ))}
                  </div>
                )}
                <Link href={`/portal/requests/new?destinationId=${dest.id}`}>
                  <Button variant="outline" className="w-full rounded-xl">
                    Include in Custom Trip
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
