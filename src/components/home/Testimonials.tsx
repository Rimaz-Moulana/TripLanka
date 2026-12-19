'use client';

import React from 'react';
import Star from 'lucide-react/icons/star';
import Quote from 'lucide-react/icons/quote';
import { Card, CardContent } from '@/components/ui/card';

export interface TestimonialItem {
  id: string;
  authorName: string;
  country: string;
  rating: number;
  quote: string;
  avatarUrl?: string | null;
  tripTitle?: string | null;
}

const Testimonials = ({ testimonials }: { testimonials: TestimonialItem[] }) => {
  return (
    <section className="py-24 bg-slate-900 text-white overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14">
          <Quote className="w-10 h-10 text-primary/60 mx-auto mb-4" />
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Voices of Our <span className="text-primary italic">Happy Travelers</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Verified stories from international guests who explored Sri Lanka with TripLanka.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {testimonials.map((t) => (
            <Card key={t.id} className="bg-white/5 border-white/10 text-white">
              <CardContent className="p-7 flex flex-col h-full justify-between">
                <div>
                  <div className="flex gap-1 mb-4 text-amber-400">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-base italic text-slate-200 mb-6 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                  {t.avatarUrl ? (
                    <img src={t.avatarUrl} alt={t.authorName} className="w-11 h-11 rounded-full object-cover" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-primary/30 flex items-center justify-center font-bold">
                      {t.authorName[0]}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-white text-sm">{t.authorName}</h4>
                    <p className="text-xs text-slate-400">{t.country}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
