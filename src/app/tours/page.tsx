'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Clock, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiFetch } from '@/lib/api';
import type { TourPackageItem } from '@/lib/types';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';

export default function ToursPage() {
  const [packages, setPackages] = useState<TourPackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const { currencies, displayCurrency } = usePlatform();

  const categories = ['All', 'Beach', 'Culture', 'Wildlife', 'Honeymoon', 'Adventure'];

  useEffect(() => {
    apiFetch<TourPackageItem[]>('/destinations/packages')
      .then((res) => setPackages(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredTours = packages.filter((tour) => {
    const matchCat = filter === 'All' || tour.category === filter;
    const matchSearch =
      !search.trim() ||
      tour.title.toLowerCase().includes(search.toLowerCase()) ||
      tour.summary.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar forceSolid />

      <section className="relative pt-32 pb-16 bg-slate-900 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Explore Our <span className="text-sky-300 italic">Tour Packages</span>
          </h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Private chauffeur-driven journeys across Sri Lanka—fully customizable in your Traveler Portal.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-1/4 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-primary" /> Category
                </h3>
                <div className="space-y-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilter(cat)}
                      className={`w-full text-left px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        filter === cat ? 'bg-primary text-white shadow' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-primary/5 p-6 rounded-2xl border border-primary/15">
                <h4 className="font-bold text-primary mb-2">Need a Custom Itinerary?</h4>
                <p className="text-sm text-slate-600 mb-4">
                  Tell us your arrival date and interests, and our travel manager will craft a bespoke route.
                </p>
                <Link href="/portal/requests/new">
                  <Button className="w-full rounded-xl">Submit Travel Request</Button>
                </Link>
              </div>
            </aside>

            <div className="lg:w-3/4">
              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <p className="text-slate-500 text-sm">
                  Showing <b>{filteredTours.length}</b> tour packages
                </p>
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tours..."
                    className="pl-10 rounded-xl bg-white"
                  />
                </div>
              </div>

              {loading ? (
                <div className="text-center py-16 text-slate-500">Loading curated Sri Lanka packages...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                  {filteredTours.map((tour) => (
                    <Card key={tour.id} className="group overflow-hidden rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all">
                      <div className="relative h-56">
                        <Image src={tour.imageUrl} alt={tour.title} fill className="object-cover" />
                        <Badge className="absolute top-4 left-4 bg-white/95 text-slate-900 border-0">{tour.category}</Badge>
                      </div>
                      <CardContent className="p-6">
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">
                          <Clock className="w-3.5 h-3.5" /> {tour.durationLabel}
                        </div>
                        <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">{tour.title}</h3>
                        <p className="text-slate-600 text-sm mb-5 line-clamp-2">{tour.summary}</p>
                        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                          <div>
                            <p className="text-xs text-slate-400 font-bold uppercase">From</p>
                            <p className="text-xl font-bold text-primary">
                              {currencies.length > 0
                                ? formatMoneyFromLkr(tour.basePriceLkr, displayCurrency, currencies)
                                : `$${tour.basePriceUsd}`}
                            </p>
                          </div>
                          <Link href={`/tours/${tour.slug}`}>
                            <Button variant="outline" className="rounded-xl border-primary text-primary hover:bg-primary hover:text-white">
                              View Details
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
