'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Globe, Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface CmsPageRow {
  id: string;
  slug: string;
  title: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  status: string;
  version: number;
  draftContent: Record<string, unknown>;
}

export default function AdminCmsPage() {
  const [pages, setPages] = useState<CmsPageRow[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('home');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [heroBadge, setHeroBadge] = useState('');
  const [ctaHeading, setCtaHeading] = useState('');
  const [rawJson, setRawJson] = useState('{}');

  const [testimonials, setTestimonials] = useState<Array<{ id: string; authorName: string; country: string; quote: string }>>([]);
  const [faqs, setFaqs] = useState<Array<{ id: string; category: string; question: string; answer: string }>>([]);
  const [inquiries, setInquiries] = useState<Array<{ id: string; name: string; email: string; subject?: string; message: string; status: string }>>([]);

  const [newFaq, setNewFaq] = useState({ category: 'General', question: '', answer: '' });
  const [newTesti, setNewTesti] = useState({ authorName: '', country: '', quote: '', rating: 5 });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [p, t, f, inq] = await Promise.all([
      apiFetch<CmsPageRow[]>('/cms/pages'),
      apiFetch<typeof testimonials>('/cms/testimonials'),
      apiFetch<typeof faqs>('/cms/faqs'),
      apiFetch<typeof inquiries>('/cms/inquiries'),
    ]);
    setPages(p.data ?? []);
    setTestimonials(t.data ?? []);
    setFaqs(f.data ?? []);
    setInquiries(inq.data ?? []);

    const current = (p.data ?? []).find((item) => item.slug === selectedSlug) || p.data?.[0];
    if (current) selectPage(current);
  };

  const selectPage = (page: CmsPageRow) => {
    setSelectedSlug(page.slug);
    setSeoTitle(page.seoTitle || '');
    setSeoDescription(page.seoDescription || '');
    const c = page.draftContent || {};
    setHeroTitle(String(c.heroTitle || c.heading || ''));
    setHeroSubtitle(String(c.heroSubtitle || c.story || c.subtitle || ''));
    setHeroBadge(String(c.heroBadge || c.eyebrow || ''));
    setCtaHeading(String(c.ctaBannerHeading || ''));
    setRawJson(JSON.stringify(c, null, 2));
  };

  useEffect(() => {
    load();
  }, []);

  const saveDraft = async (publishImmediately: boolean) => {
    let parsedContent: Record<string, unknown> = {};
    try {
      parsedContent = JSON.parse(rawJson);
    } catch {
      parsedContent = {};
    }

    if (selectedSlug === 'home') {
      parsedContent = {
        ...parsedContent,
        heroBadge,
        heroTitle,
        heroSubtitle,
        ctaBannerHeading: ctaHeading,
      };
    } else if (selectedSlug === 'about') {
      parsedContent = { ...parsedContent, eyebrow: heroBadge, heading: heroTitle, story: heroSubtitle };
    } else if (selectedSlug === 'services') {
      parsedContent = { ...parsedContent, heading: heroTitle, subtitle: heroSubtitle };
    }

    await apiFetch(`/cms/pages/${selectedSlug}${publishImmediately ? '?publish=true' : ''}`, {
      method: 'PUT',
      body: JSON.stringify({ seoTitle, seoDescription, draftContent: parsedContent }),
    });
    setMsg(publishImmediately ? `Published "${selectedSlug}" live to public website!` : `Saved "${selectedSlug}" draft.`);
    await load();
  };

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/cms/faqs', { method: 'POST', body: JSON.stringify(newFaq) });
    setNewFaq({ category: 'General', question: '', answer: '' });
    setMsg('FAQ added & published.');
    await load();
  };

  const addTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/cms/testimonials', { method: 'POST', body: JSON.stringify(newTesti) });
    setNewTesti({ authorName: '', country: '', quote: '', rating: 5 });
    setMsg('Testimonial published.');
    await load();
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Website Content Management (CMS)</h1>
          <p className="text-sm text-slate-600">Edit pages, hero sections, SEO metadata, testimonials, FAQs, and publish live.</p>
        </div>
        <Link href="/" target="_blank">
          <Button variant="outline" className="rounded-xl gap-2">
            <Globe className="w-4 h-4" /> View Live Website <ExternalLink className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

      <div className="bg-white rounded-3xl border p-6 space-y-5">
        <div className="flex flex-wrap gap-2 border-b pb-4">
          {pages.map((p) => (
            <button
              key={p.slug}
              onClick={() => selectPage(p)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                selectedSlug === p.slug ? 'bg-primary text-white border-primary' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {p.title} (v{p.version})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">SEO Page Title</label>
            <Input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">SEO Meta Description</label>
            <Input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Eyebrow / Hero Badge</label>
            <Input value={heroBadge} onChange={(e) => setHeroBadge(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Primary Heading / Hero Title</label>
            <Input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label className="text-xs font-semibold text-slate-600">Subtitle / Main Story Copy</label>
            <textarea value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} className="w-full min-h-[80px] rounded-xl border p-3 text-sm" />
          </div>
          {selectedSlug === 'home' && (
            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Bottom CTA Banner Heading</label>
              <Input value={ctaHeading} onChange={(e) => setCtaHeading(e.target.value)} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => saveDraft(false)} className="rounded-xl gap-2">
            <Save className="w-4 h-4" /> Save Draft
          </Button>
          <Button onClick={() => saveDraft(true)} className="rounded-xl gap-2">
            Publish Live Changes
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={addFaq} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">FAQs ({faqs.length})</h2>
          <Input required placeholder="Question" value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
          <textarea required placeholder="Answer" value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} className="w-full rounded-xl border p-3 text-sm" />
          <Button type="submit" size="sm" className="rounded-xl">Add FAQ</Button>
          <div className="divide-y max-h-48 overflow-y-auto text-xs pt-2">
            {faqs.map((f) => (
              <div key={f.id} className="py-2">
                <p className="font-bold">{f.question}</p>
                <p className="text-slate-500">{f.answer}</p>
              </div>
            ))}
          </div>
        </form>

        <form onSubmit={addTestimonial} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Testimonials ({testimonials.length})</h2>
          <div className="grid grid-cols-2 gap-2">
            <Input required placeholder="Traveler Name" value={newTesti.authorName} onChange={(e) => setNewTesti({ ...newTesti, authorName: e.target.value })} />
            <Input required placeholder="Country" value={newTesti.country} onChange={(e) => setNewTesti({ ...newTesti, country: e.target.value })} />
          </div>
          <textarea required placeholder="Quote" value={newTesti.quote} onChange={(e) => setNewTesti({ ...newTesti, quote: e.target.value })} className="w-full rounded-xl border p-3 text-sm" />
          <Button type="submit" size="sm" variant="secondary" className="rounded-xl">Publish Testimonial</Button>
          <div className="divide-y max-h-48 overflow-y-auto text-xs pt-2">
            {testimonials.map((t) => (
              <div key={t.id} className="py-2">
                <p className="font-bold">{t.authorName} ({t.country})</p>
                <p className="text-slate-500">&ldquo;{t.quote}&rdquo;</p>
              </div>
            ))}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border p-6 space-y-3">
        <h2 className="font-bold text-lg">Website & Support Inquiries ({inquiries.length})</h2>
        <div className="divide-y text-sm">
          {inquiries.map((inq) => (
            <div key={inq.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-bold">{inq.name} ({inq.email})</p>
                <p className="text-xs text-slate-600">{inq.subject} — {inq.message}</p>
              </div>
              <StatusBadge status={inq.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
