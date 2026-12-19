'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { BookNowButton } from '@/components/ui/BookNowButton';

export interface HeroContent {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroVideoUrl?: string;
  heroPosterUrl?: string;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
}

const HeroSection = ({ content }: { content?: HeroContent }) => {
  const title = content?.heroTitle || 'Discover Paradise in Sri Lanka';
  const subtitle =
    content?.heroSubtitle ||
    'Private chauffeur-driven tours, our own modern fleet, curated itineraries, and local experts across the Pearl of the Indian Ocean.';
  const badge = content?.heroBadge || 'SLTDA Licensed Sri Lanka Travel Partner';

  return (
    <section className="relative h-screen min-h-[640px] w-full flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
          poster={
            content?.heroPosterUrl ||
            'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=2000&auto=format&fit=crop'
          }
        >
          <source
            src={
              content?.heroVideoUrl ||
              'https://assets.mixkit.co/videos/preview/mixkit-beach-waves-on-the-golden-sand-34563-large.mp4'
            }
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-black/45 bg-gradient-to-b from-black/65 via-black/20 to-black/70" />
      </div>

      <div className="container relative z-10 mx-auto px-4 text-center text-white">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-4xl mx-auto"
        >
          <span className="inline-block px-4 py-1.5 mb-6 text-xs md:text-sm font-semibold tracking-wider uppercase bg-primary/30 backdrop-blur-md rounded-full border border-white/25">
            {badge}
          </span>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-tight">
            {title}
          </h1>
          <p className="text-base md:text-xl text-white/90 mb-10 max-w-2xl mx-auto font-light leading-relaxed">
            {subtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <BookNowButton size="lg" className="rounded-full px-8 text-base h-14 bg-primary hover:bg-primary/90 min-w-[210px]">
              {content?.primaryCtaLabel || 'Plan My Custom Trip'}
            </BookNowButton>
            <Link href="/tours">
              <Button
                size="lg"
                variant="outline"
                className="rounded-full px-8 text-base h-14 bg-white/10 hover:bg-white/20 border-white/30 text-white min-w-[210px]"
              >
                {content?.secondaryCtaLabel || 'Explore Tour Packages'}
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
