import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Car, Compass, Plane, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

async function loadServicesPage() {
  const apiBase = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${apiBase}/api/v1/cms/public/pages/services`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data?.content as {
      heading?: string;
      subtitle?: string;
      services?: Array<{ title: string; description: string }>;
    };
  } catch {
    return null;
  }
}

export default async function ServicesPage() {
  const content = await loadServicesPage();
  const services = content?.services ?? [
    { title: 'Chauffeur-Driven Private Tours', description: 'Modern company-owned vehicles with licensed English-speaking drivers.' },
    { title: 'Bespoke Multi-Day Itineraries', description: 'Personalized plans tailored around wildlife, culture, beaches & wellness.' },
    { title: 'Airport Transfers & VIP Meet', description: '24/7 arrivals & departures at Bandaranaike (CMB) and Mattala (HRI).' },
    { title: 'Train & Safari Coordination', description: 'Hill-country scenic train reservations and private 4x4 national park jeeps.' },
  ];

  const icons = [Car, Compass, Plane, ShieldCheck];

  return (
    <main className="min-h-screen bg-white">
      <Navbar forceSolid />
      <section className="pt-32 pb-16 bg-slate-900 text-white text-center">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{content?.heading || 'Our Sri Lanka Travel Services'}</h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-lg">
            {content?.subtitle || 'Everything handled seamlessly by our dedicated local operations team.'}
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl">
          {services.map((svc, idx) => {
            const Icon = icons[idx % icons.length];
            return (
              <div key={idx} className="p-8 rounded-3xl border border-slate-200 bg-[#f8f5ef] space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">{svc.title}</h2>
                <p className="text-slate-600 text-sm leading-relaxed">{svc.description}</p>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <Link href="/portal/requests/new">
            <Button size="lg" className="rounded-full px-8">
              Plan Your Custom Sri Lanka Trip
            </Button>
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
