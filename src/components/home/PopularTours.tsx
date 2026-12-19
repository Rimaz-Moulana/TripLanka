'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Clock from 'lucide-react/icons/clock';
import ArrowRight from 'lucide-react/icons/arrow-right';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { TourPackageItem } from '@/lib/types';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { formatMoneyFromLkr } from '@/lib/currency';

const PopularTours = ({ packages }: { packages: TourPackageItem[] }) => {
  const { currencies, displayCurrency } = usePlatform();

  return (
    <section className="py-24 bg-white" id="tours">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
          <div className="max-w-2xl">
            <Badge variant="outline" className="mb-4 text-primary border-primary/20 bg-primary/5">
              Handpicked Experiences
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4">
              Most Popular <span className="text-primary italic">Tour Packages</span>
            </h2>
            <p className="text-slate-600 text-lg">
              Carefully crafted itineraries backed by our own private fleet and certified chauffeur guides.
            </p>
          </div>
          <Link href="/tours">
            <Button variant="ghost" className="group text-primary hover:bg-primary/5 gap-2 font-bold">
              View All Packages <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {packages.slice(0, 4).map((tour) => (
            <Card
              key={tour.id}
              className="group overflow-hidden rounded-2xl border border-slate-100 shadow-lg hover:shadow-2xl transition-all duration-300 h-full flex flex-col"
            >
              <div className="relative h-56 overflow-hidden">
                <Image
                  src={tour.imageUrl}
                  alt={tour.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute top-4 left-4">
                  <Badge className="bg-white/90 text-slate-900 border-0 font-bold">{tour.category}</Badge>
                </div>
                <div className="absolute bottom-4 right-4 bg-primary text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                  {currencies.length > 0
                    ? formatMoneyFromLkr(tour.basePriceLkr, displayCurrency, currencies)
                    : `$${tour.basePriceUsd}`}
                </div>
              </div>
              <CardContent className="p-6 flex-grow flex flex-col">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">
                  <Clock className="w-3.5 h-3.5" /> {tour.durationLabel}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-primary transition-colors">
                  {tour.title}
                </h3>
                <ul className="space-y-1.5 mb-6 flex-grow">
                  {(Array.isArray(tour.highlights) ? tour.highlights : []).slice(0, 3).map((highlight, i) => (
                    <li key={i} className="text-sm text-slate-500 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0 mt-2" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
                <Link href={`/tours/${tour.slug}`}>
                  <Button className="w-full rounded-xl font-bold">View & Customize</Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PopularTours;
