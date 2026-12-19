'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Compass from 'lucide-react/icons/compass';
import Facebook from 'lucide-react/icons/facebook';
import Instagram from 'lucide-react/icons/instagram';
import Twitter from 'lucide-react/icons/twitter';
import Mail from 'lucide-react/icons/mail';
import Phone from 'lucide-react/icons/phone';
import MapPin from 'lucide-react/icons/map-pin';
import Send from 'lucide-react/icons/send';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { apiFetch } from '@/lib/api';

const Footer = () => {
  const { general, branding } = usePlatform();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      await apiFetch('/cms/public/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Newsletter Subscriber',
          email: newsletterEmail,
          subject: 'Newsletter Subscription',
          message: `Subscribed via website footer: ${newsletterEmail}`,
          source: 'website',
        }),
      });
      setSubscribed(true);
      setNewsletterEmail('');
    } catch {
      // ignore error
    }
  };

  return (
    <footer className="bg-slate-950 text-white pt-16 pb-8 no-print">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          <div className="space-y-6">
            <Link href="/" className="group flex items-center space-x-2 w-fit">
              <div className="p-1.5 rounded-xl bg-gradient-to-tr from-primary to-secondary text-white">
                <Compass className="w-5 h-5 md:w-6 md:h-6" />
              </div>
              <span className="text-xl md:text-2xl font-black tracking-tighter text-white group-hover:text-primary transition-colors">
                {(branding.siteName || general.applicationName || 'TRIPLANKA').toUpperCase()}
              </span>
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed">
              {branding.footerTagline ||
                'Your gateway to discovering the wonders of Sri Lanka. Private fleet, certified drivers, and bespoke itineraries.'}
            </p>
            <div className="flex space-x-3">
              <a href={general.socialLinks?.facebook || '#'} className="bg-white/10 p-2 rounded-full hover:bg-primary transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href={general.socialLinks?.instagram || '#'} className="bg-white/10 p-2 rounded-full hover:bg-primary transition-colors">
                <Instagram className="w-4 h-4" />
              </a>
              <a href={general.socialLinks?.twitter || '#'} className="bg-white/10 p-2 rounded-full hover:bg-primary transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Explore</h4>
            <ul className="space-y-2.5 text-slate-400 text-sm">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/tours" className="hover:text-white transition-colors">Tour Packages</Link></li>
              <li><Link href="/destinations" className="hover:text-white transition-colors">Destinations</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">Services & Fleet</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact & FAQ</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Contact Info</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{general.address || '123 Galle Road, Colombo 03, Sri Lanka'}</span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span>{general.phone || '+94 77 123 4567'}</span>
              </li>
              <li className="flex items-center space-x-3">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span>{general.email || 'hello@triplanka.com'}</span>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Travel Updates</h4>
            <p className="text-slate-400 text-sm">
              Subscribe for seasonal Sri Lanka itineraries and private tour offers.
            </p>
            <form onSubmit={handleSubscribe} className="flex space-x-2">
              <Input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your email"
                className="bg-white/5 border-white/10 text-white placeholder:text-slate-500"
              />
              <Button type="submit" size="icon" className="shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </form>
            {subscribed && <p className="text-xs text-emerald-400">Subscribed! Thank you.</p>}
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center text-slate-500 text-xs">
          <p>© {new Date().getFullYear()} {branding.footerCopyright || 'TripLanka Tours & Travels. All rights reserved.'}</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <Link href="/portal" className="hover:text-white transition-colors">Traveler Portal</Link>
            <Link href="/driver" className="hover:text-white transition-colors">Driver Portal</Link>
            <Link href="/admin" className="hover:text-white transition-colors">Operations Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
