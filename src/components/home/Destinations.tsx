'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MapPin from 'lucide-react/icons/map-pin';
import ArrowRight from 'lucide-react/icons/arrow-right';
import { Button } from '@/components/ui/button';
import type { DestinationItem } from '@/lib/types';

const Destinations = ({ destinations }: { destinations: DestinationItem[] }) => {
  const featured = destinations.filter((d) => d.isFeatured).slice(0, 6);
  const list = featured.length > 0 ? featured : destinations.slice(0, 6);

  return (
    <section className="py-24 bg-[#f8f5ef]" id="destinations">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
          <div className="max-w-2xl">
            <span className="text-primary font-bold uppercase tracking-widest text-sm mb-3 block">Explore Sri Lanka</span>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4">
              Our Top <span className="text-primary italic">Destinations</span>
            </h2>
            <p className="text-slate-600 text-lg">
              From UNESCO ancient kingdoms to misty tea gardens and leopard-rich national parks.
            </p>
          </div>
          <Link href="/destinations">
            <Button variant="outline" className="rounded-full gap-2">
              All Destinations <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {list.map((dest) => (
            <Link
              key={dest.id}
              href={`/destinations#${dest.slug}`}
              className="relative group h-[360px] rounded-3xl overflow-hidden block shadow-md"
            >
              <Image
                src={dest.imageUrl}
                alt={dest.name}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-7">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span className="text-white/80 text-xs font-semibold uppercase tracking-wider">
                    {dest.region || 'Sri Lanka'}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-1.5">{dest.name}</h3>
                <p className="text-white/80 text-sm line-clamp-2">{dest.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Destinations;
