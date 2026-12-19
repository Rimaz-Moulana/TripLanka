'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { FormDefinition } from '@/lib/types';
import { DynamicFormRenderer } from '@/components/metadata/DynamicFormRenderer';
import { usePlatform } from '@/components/providers/PlatformProvider';

export default function ContactPage() {
  const { general } = usePlatform();
  const [formDef, setFormDef] = useState<FormDefinition | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<FormDefinition>('/metadata/forms/public_contact_form')
      .then((res) => setFormDef(res.data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/cms/public/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: String(values.name || ''),
          email: String(values.email || ''),
          phone: String(values.phone || ''),
          subject: String(values.subject || ''),
          message: String(values.message || ''),
          source: 'website',
        }),
      });
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message || 'Failed to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar forceSolid />

      <section className="pt-32 pb-16 bg-slate-900 text-white text-center">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Contact <span className="text-sky-300 italic">Us</span>
          </h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Have questions about Sri Lanka tours, vehicles, or custom itineraries? Send us a message anytime.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="space-y-6">
            <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm">
              <div className="bg-primary/10 w-11 h-11 rounded-2xl flex items-center justify-center mb-4">
                <Phone className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold mb-1">24/7 Operations Desk</h3>
              <p className="text-slate-500 text-sm mb-2">Direct assistance for international arrivals.</p>
              <p className="text-primary font-bold">{general.phone || '+94 77 123 4567'}</p>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm">
              <div className="bg-secondary/10 w-11 h-11 rounded-2xl flex items-center justify-center mb-4">
                <Mail className="w-5 h-5 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-1">Email Our Team</h3>
              <p className="text-slate-500 text-sm mb-2">Fast turnaround from our travel managers.</p>
              <p className="text-secondary font-bold">{general.email || 'hello@triplanka.com'}</p>
            </div>

            <div className="bg-slate-900 p-7 rounded-3xl text-white">
              <div className="bg-white/10 w-11 h-11 rounded-2xl flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold mb-1">Colombo Head Office</h3>
              <p className="text-slate-300 text-sm">{general.address || '123 Galle Road, Colombo 03, Sri Lanka'}</p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">Send Us a Message</h2>
            {submitted ? (
              <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-bold text-emerald-900">Message Received!</h3>
                <p className="text-sm text-emerald-800">Our customer support team will respond to your inquiry shortly.</p>
              </div>
            ) : (
              <>
                {error && <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
                {formDef ? (
                  <DynamicFormRenderer formDef={formDef} onSubmit={handleSubmit} isSubmitting={submitting} />
                ) : (
                  <p className="text-sm text-slate-500">Loading dynamic contact form...</p>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
