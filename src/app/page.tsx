import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import HeroSection, { HeroContent } from '@/components/home/HeroSection';
import SearchForm from '@/components/home/SearchForm';
import PopularTours from '@/components/home/PopularTours';
import Destinations from '@/components/home/Destinations';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import Testimonials, { TestimonialItem } from '@/components/home/Testimonials';
import { BookNowButton } from '@/components/ui/BookNowButton';
import { Button } from '@/components/ui/button';
import type { DestinationItem, TourPackageItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadPublicBundle() {
  const apiBase = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${apiBase}/api/v1/cms/public/bundle`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data as {
      pages?: Record<string, { seoTitle?: string; seoDescription?: string; content?: HeroContent & Record<string, string> }>;
      destinations?: DestinationItem[];
      packages?: TourPackageItem[];
      testimonials?: TestimonialItem[];
      faqs?: Array<{ id: string; category: string; question: string; answer: string }>;
    };
  } catch {
    return null;
  }
}

export default async function Home() {
  const bundle = await loadPublicBundle();
  const homePage = bundle?.pages?.home;
  const heroContent = homePage?.content;
  const packages = bundle?.packages ?? [];
  const destinations = bundle?.destinations ?? [];
  const testimonials = bundle?.testimonials ?? [];
  const faqs = bundle?.faqs ?? [];

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      <div className="relative">
        <HeroSection content={heroContent} />
        <SearchForm />
      </div>

      <PopularTours packages={packages} />
      <WhyChooseUs />
      <Destinations destinations={destinations} />

      {/* CTA Banner */}
      <section className="py-20 bg-primary overflow-hidden relative">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight">
            {heroContent?.ctaBannerHeading || 'Ready to Plan Your Dream Vacation?'}
          </h2>
          <p className="text-white/85 text-lg mb-10 max-w-2xl mx-auto">
            {heroContent?.ctaBannerSubtitle ||
              'Submit your custom travel preferences and receive a personalized day-by-day Sri Lanka itinerary and transparent quotation.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <BookNowButton className="bg-white text-primary px-9 py-6 rounded-full font-bold text-base hover:bg-slate-50 shadow-xl">
              Get a Free Quote
            </BookNowButton>
            <Link href="/portal/requests/new">
              <Button variant="outline" className="bg-white/10 text-white border-white/30 px-9 py-6 rounded-full font-bold text-base hover:bg-white/20">
                Open Traveler Portal
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Testimonials testimonials={testimonials} />

      {faqs.length > 0 && (
        <section className="py-20 bg-[#f8f5ef]">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="text-center mb-12">
              <span className="text-primary font-bold uppercase tracking-widest text-xs">Need Help?</span>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mt-2">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <div key={faq.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
                  <h3 className="font-bold text-slate-900 mb-2">{faq.question}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </main>
  );
}
