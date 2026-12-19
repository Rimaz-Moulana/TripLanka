'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Globe, RefreshCw, ShieldCheck, Trash2, AlertTriangle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface CustomDomainRow {
  id: string;
  domain: string;
  isPrimary: boolean;
  status: 'PENDING_DNS' | 'DNS_VERIFIED' | 'ACTIVE' | 'DISABLED';
  verificationToken: string;
  txtRecordName: string;
  expectedTxtValue: string;
  expectedTarget: string;
  dnsVerified: boolean;
  txtRecordValid: boolean;
  routingRecordValid: boolean;
  forceActivated: boolean;
  lastCheckedAt?: string | null;
  lastDiagnostics?: {
    txtRecords?: string[];
    cnameRecords?: string[];
    aRecords?: string[];
    errors?: string[];
  };
  proxySnippets?: { caddy: string; nginx: string };
}

export function CustomDomainsPanel() {
  const [domains, setDomains] = useState<CustomDomainRow[]>([]);
  const [domainInput, setDomainInput] = useState('');
  const [targetInput, setTargetInput] = useState('app.triplanka.com');
  const [forceOverrideMap, setForceOverrideMap] = useState<Record<string, boolean>>({});
  const [showProxyId, setShowProxyId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await apiFetch<CustomDomainRow[]>('/domains');
      setDomains(res.data ?? []);
    } catch {
      // ignore if user lacks permission
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const res = await apiFetch<CustomDomainRow>('/domains', {
        method: 'POST',
        body: JSON.stringify({ domain: domainInput, expectedTarget: targetInput }),
      });
      setDomainInput('');
      setMsg(`Added "${res.data.domain}". Add the DNS records below at your registrar, then click Verify DNS.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const verifyDns = async (id: string) => {
    setBusyId(id);
    setError('');
    setMsg('');
    try {
      const res = await apiFetch<CustomDomainRow>(`/domains/${id}/verify`, { method: 'POST' });
      if (res.data.dnsVerified) {
        setMsg(`DNS verified for ${res.data.domain}! You can now activate it.`);
      } else {
        setMsg(`DNS check completed for ${res.data.domain}. Waiting on registrar propagation (check diagnostics below).`);
      }
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const activateDomain = async (id: string) => {
    setBusyId(id);
    setError('');
    setMsg('');
    try {
      const forceOverride = Boolean(forceOverrideMap[id]);
      const res = await apiFetch<CustomDomainRow>(`/domains/${id}/activate`, {
        method: 'POST',
        body: JSON.stringify({ forceOverride }),
      });
      setMsg(`Domain "${res.data.domain}" is now ACTIVE and allowed for live API/CORS traffic.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setPrimary = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      const res = await apiFetch<CustomDomainRow>(`/domains/${id}/primary`, { method: 'POST' });
      setMsg(`"${res.data.domain}" is now the Primary Custom Domain.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const deactivateDomain = async (id: string) => {
    setBusyId(id);
    await apiFetch(`/domains/${id}/deactivate`, { method: 'POST' });
    setMsg('Domain deactivated.');
    await load();
    setBusyId(null);
  };

  const deleteDomain = async (id: string) => {
    setBusyId(id);
    await apiFetch(`/domains/${id}`, { method: 'DELETE' });
    setMsg('Domain removed.');
    await load();
    setBusyId(null);
  };

  const copyText = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setMsg('Copied to clipboard.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border p-6 space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2 text-slate-900">
            <Globe className="w-5 h-5 text-primary" /> Custom Domain & Live Activation
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Connect your purchased domain (e.g. <code>tours.yourcompany.com</code>), verify DNS ownership, and activate live routing & CORS.
          </p>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      <form onSubmit={addDomain} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-semibold text-slate-600">Purchased Domain</label>
          <Input
            required
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="e.g. tours.srilankatrips.com"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-semibold text-slate-600">Target Server Host or Public IP</label>
          <Input
            required
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            placeholder="app.triplanka.com or 203.0.113.10"
          />
        </div>
        <Button type="submit" className="rounded-xl">Add Domain</Button>
      </form>

      {domains.length === 0 ? (
        <p className="text-xs text-slate-500">No custom domains added yet.</p>
      ) : (
        <div className="space-y-4">
          {domains.map((d) => {
            const isApex = d.domain.split('.').length <= 2;
            return (
              <div key={d.id} className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-base text-slate-900">{d.domain}</span>
                    <StatusBadge status={d.status} />
                    {d.isPrimary && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                        PRIMARY
                      </span>
                    )}
                    {d.forceActivated && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        PROXY OVERRIDE
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === d.id}
                      onClick={() => verifyDns(d.id)}
                      className="rounded-xl gap-1.5 text-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Verify DNS
                    </Button>
                    {d.status !== 'ACTIVE' ? (
                      <Button
                        size="sm"
                        disabled={busyId === d.id}
                        onClick={() => activateDomain(d.id)}
                        className="rounded-xl gap-1.5 text-xs"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Activate Domain
                      </Button>
                    ) : (
                      <>
                        {!d.isPrimary && (
                          <Button size="sm" variant="secondary" onClick={() => setPrimary(d.id)} className="rounded-xl text-xs">
                            Set Primary
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => deactivateDomain(d.id)} className="rounded-xl text-xs">
                          Deactivate
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => deleteDomain(d.id)} className="rounded-xl text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* DNS Instructions Table */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-400 uppercase border-b bg-slate-50">
                        <th className="p-2.5">Type</th>
                        <th className="p-2.5">Host / Name</th>
                        <th className="p-2.5">Target / Value</th>
                        <th className="p-2.5">Check</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100">
                        <td className="p-2.5 font-bold">{isApex ? 'A / ALIAS' : 'CNAME'}</td>
                        <td className="p-2.5 font-mono">{d.domain}</td>
                        <td className="p-2.5 font-mono flex items-center gap-2">
                          <span>{d.expectedTarget}</span>
                          <button type="button" onClick={() => copyText(d.expectedTarget)} className="text-slate-400 hover:text-primary">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="p-2.5">
                          {d.routingRecordValid ? (
                            <span className="text-emerald-600 font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Routed
                            </span>
                          ) : (
                            <span className="text-amber-600 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold">TXT</td>
                        <td className="p-2.5 font-mono">{d.txtRecordName}</td>
                        <td className="p-2.5 font-mono flex items-center gap-2">
                          <span>{d.expectedTxtValue}</span>
                          <button type="button" onClick={() => copyText(d.expectedTxtValue)} className="text-slate-400 hover:text-primary">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="p-2.5">
                          {d.txtRecordValid ? (
                            <span className="text-emerald-600 font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : (
                            <span className="text-amber-600 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {d.status !== 'ACTIVE' && (
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(forceOverrideMap[d.id])}
                      onChange={(e) => setForceOverrideMap({ ...forceOverrideMap, [d.id]: e.target.checked })}
                      className="accent-primary"
                    />
                    <span>Proxy / Local Override (activate immediately if behind Cloudflare Proxy or local hosts testing)</span>
                  </label>
                )}

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">
                    {d.lastCheckedAt ? `Last DNS check: ${new Date(d.lastCheckedAt).toLocaleString()}` : 'DNS not checked yet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowProxyId(showProxyId === d.id ? null : d.id)}
                    className="text-primary font-semibold hover:underline"
                  >
                    {showProxyId === d.id ? 'Hide HTTPS Proxy Config' : 'Show Caddy / Nginx HTTPS Config'}
                  </button>
                </div>

                {showProxyId === d.id && d.proxySnippets && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-900 text-slate-100 rounded-xl p-3 text-[11px] font-mono overflow-x-auto">
                      <div className="flex justify-between text-sky-300 mb-1">
                        <span>Caddyfile (Auto Let&apos;s Encrypt HTTPS)</span>
                        <button type="button" onClick={() => copyText(d.proxySnippets!.caddy)}>Copy</button>
                      </div>
                      <pre>{d.proxySnippets.caddy}</pre>
                    </div>
                    <div className="bg-slate-900 text-slate-100 rounded-xl p-3 text-[11px] font-mono overflow-x-auto">
                      <div className="flex justify-between text-sky-300 mb-1">
                        <span>Nginx Virtual Host</span>
                        <button type="button" onClick={() => copyText(d.proxySnippets!.nginx)}>Copy</button>
                      </div>
                      <pre>{d.proxySnippets.nginx}</pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
