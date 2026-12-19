'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Clock, CheckCircle2, XCircle, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import type { TourPackageItem } from '@/lib/types';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';
import { useAuth } from '@/components/providers/AuthProvider';

export default function TourDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { currencies, displayCurrency } = usePlatform();
  const [tour, setTour] = useState<TourPackageItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<TourPackageItem>(`/destinations/packages/${String(params.slug)}`)
      .then((res) => setTour(res.data))
      .catch(() => setTour(null))
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) {
    return (
      <main className="min-h-screen bg-white">
        <Navbar forceSolid />
        <div className="pt-40 text-center text-slate-500">Loading tour package...</div>
      </main>
    );
  }

  if (!tour) {
    return (
      <main className="min-h-screen bg-white">
        <Navbar forceSolid />
        <div className="pt-40 text-center space-y-4">
          <h1 className="text-2xl font-bold">Tour Package Not Found</h1>
          <Link href="/tours">
            <Button>Back to Tours</Button>
          </Link>
        </div>
      </main>
    );
  }

  const handleRequestPackage = () => {
    const target = `/portal/requests/new?packageId=${encodeURIComponent(tour.id)}`;
    router.push(user ? target : `/register?next=${encodeURIComponent(target)}`);
  };

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      <section className="relative h-[55vh] min-h-[420px] pt-20">
        <Image src={tour.imageUrl} alt={tour.title} fill className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />
        <div className="container mx-auto px-4 absolute bottom-0 left-0 right-0 pb-10">
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge className="bg-primary text-white border-0">{tour.category}</Badge>
            <Badge className="bg-white/20 backdrop-blur text-white border-white/20">{tour.durationLabel}</Badge>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-3">{tour.title}</h1>
          <div className="flex items-center gap-6 text-white/85 text-sm">
            <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-sky-300" /> Sri Lanka</span>
            <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-sky-300" /> Private Vehicle & Chauffeur</span>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-12">
            <div className="lg:w-2/3 space-y-8">
              <div className="flex items-center gap-4 pb-6 border-b">
                <div className="bg-primary/10 p-3 rounded-full">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase">Duration</p>
                  <p className="text-lg font-bold text-slate-900">{tour.durationLabel}</p>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-3">Overview</h2>
                <p className="text-slate-600 leading-relaxed">{tour.description}</p>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-4">Tour Highlights</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(Array.isArray(tour.highlights) ? tour.highlights : []).map((h, i) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-slate-700 font-medium text-sm">{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-emerald-50/60 p-6 rounded-2xl border border-emerald-100">
                  <h4 className="font-bold text-emerald-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> Included
                  </h4>
                  <ul className="space-y-2 text-sm text-emerald-800">
                    {(Array.isArray(tour.inclusions) ? tour.inclusions : []).map((inc, idx) => (
                      <li key={idx}>• {inc}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-rose-50/60 p-6 rounded-2xl border border-rose-100">
                  <h4 className="font-bold text-rose-900 mb-3 flex items-center gap-2">
                    <XCircle className="w-5 h-5" /> Excluded
                  </h4>
                  <ul className="space-y-2 text-sm text-rose-800">
                    {(Array.isArray(tour.exclusions) ? tour.exclusions : []).map((exc, idx) => (
                      <li key={idx}>• {exc}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:w-1/3">
              <Card className="sticky top-28 border-0 shadow-2xl rounded-3xl overflow-hidden">
                <div className="bg-primary p-6 text-white text-center">
                  <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Starting From</p>
                  <p className="text-4xl font-bold mt-1">
                    {currencies.length > 0
                      ? formatMoneyFromLkr(tour.basePriceLkr, displayCurrency, currencies)
                      : `$${tour.basePriceUsd}`}
                  </p>
                  <p className="text-xs opacity-75 mt-1">per person (private tour)</p>
                </div>
                <CardContent className="p-6 space-y-4">
                  <p className="text-sm text-slate-600">
                    Customize dates, vehicle category, hotels, and excursions in our Traveler Portal to receive a formal quotation.
                  </p>
                  <Button onClick={handleRequestPackage} className="w-full h-12 rounded-xl font-bold">
                    Request Custom Quote
                  </Button>
                  <Link href="/contact" className="block">
                    <Button variant="outline" className="w-full h-11 rounded-xl">
                      Ask a Travel Expert
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
