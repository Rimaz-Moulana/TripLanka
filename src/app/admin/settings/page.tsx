'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { CustomDomainsPanel } from '@/components/admin/CustomDomainsPanel';

export default function AdminSettingsPage() {
  const { general, branding, theme, maintenance, refreshBootstrap } = usePlatform();
  const [genForm, setGenForm] = useState({
    applicationName: general.applicationName || 'TripLanka',
    tagline: general.tagline || '',
    companyName: general.companyName || '',
    email: general.email || '',
    phone: general.phone || '',
    whatsapp: general.whatsapp || '',
    address: general.address || '',
    timezone: general.timezone || 'Asia/Colombo',
    displayCurrency: general.displayCurrency || 'USD',
  });
  const [themeForm, setThemeForm] = useState({
    primaryColor: theme.primaryColor || '#0c5a8a',
    secondaryColor: theme.secondaryColor || '#1b7a57',
    accentColor: theme.accentColor || '#d9a441',
  });
  const [maintEnabled, setMaintEnabled] = useState(Boolean(maintenance.enabled));
  const [templates, setTemplates] = useState<Array<{ id: string; eventKey: string; name: string; titleTpl: string; bodyTpl: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string; actor?: { email: string } | null }>>([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setGenForm({
      applicationName: general.applicationName || 'TripLanka',
      tagline: general.tagline || '',
      companyName: general.companyName || '',
      email: general.email || '',
      phone: general.phone || '',
      whatsapp: general.whatsapp || '',
      address: general.address || '',
      timezone: general.timezone || 'Asia/Colombo',
      displayCurrency: general.displayCurrency || 'USD',
    });
    setThemeForm({
      primaryColor: theme.primaryColor || '#0c5a8a',
      secondaryColor: theme.secondaryColor || '#1b7a57',
      accentColor: theme.accentColor || '#d9a441',
    });
    setMaintEnabled(Boolean(maintenance.enabled));
  }, [general, theme, maintenance]);

  useEffect(() => {
    Promise.all([
      apiFetch<typeof templates>('/notifications/templates'),
      apiFetch<typeof auditLogs>('/reports/audit-logs?limit=40'),
    ]).then(([t, a]) => {
      setTemplates(t.data ?? []);
      setAuditLogs(a.data ?? []);
    });
  }, []);

  const saveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/settings/general', { method: 'PUT', body: JSON.stringify({ category: 'general', value: { ...general, ...genForm } }) });
    await apiFetch('/settings/branding', {
      method: 'PUT',
      body: JSON.stringify({ category: 'branding', value: { ...branding, siteName: genForm.applicationName, siteTagline: genForm.tagline } }),
    });
    await apiFetch('/settings/theme', { method: 'PUT', body: JSON.stringify({ category: 'theme', value: { ...theme, ...themeForm } }) });
    await apiFetch('/settings/maintenance', { method: 'PUT', body: JSON.stringify({ category: 'maintenance', value: { ...maintenance, enabled: maintEnabled } }) });
    setMsg('Platform settings, branding, and theme saved.');
    await refreshBootstrap();
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">General Settings, Theme & System Audit</h1>
        <p className="text-sm text-slate-600">Configure company details, branding, color tokens, maintenance mode, and notification templates.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

      <form onSubmit={saveGeneral} className="bg-white rounded-3xl border p-6 space-y-4">
        <h2 className="font-bold text-lg">Application & Brand Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Application Name</label>
            <Input value={genForm.applicationName} onChange={(e) => setGenForm({ ...genForm, applicationName: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Tagline</label>
            <Input value={genForm.tagline} onChange={(e) => setGenForm({ ...genForm, tagline: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Company Legal Name</label>
            <Input value={genForm.companyName} onChange={(e) => setGenForm({ ...genForm, companyName: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Contact Email</label>
            <Input value={genForm.email} onChange={(e) => setGenForm({ ...genForm, email: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Phone</label>
            <Input value={genForm.phone} onChange={(e) => setGenForm({ ...genForm, phone: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Address</label>
            <Input value={genForm.address} onChange={(e) => setGenForm({ ...genForm, address: e.target.value })} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t">
          <div className="flex items-center gap-3">
            <input type="color" value={themeForm.primaryColor} onChange={(e) => setThemeForm({ ...themeForm, primaryColor: e.target.value })} className="w-10 h-10 rounded" />
            <span className="text-xs font-semibold">Primary (Ocean Blue)</span>
          </div>
          <div className="flex items-center gap-3">
            <input type="color" value={themeForm.secondaryColor} onChange={(e) => setThemeForm({ ...themeForm, secondaryColor: e.target.value })} className="w-10 h-10 rounded" />
            <span className="text-xs font-semibold">Secondary (Tropical Green)</span>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={maintEnabled} onChange={(e) => setMaintEnabled(e.target.checked)} className="accent-primary" />
            Maintenance Mode Enabled
          </label>
        </div>

        <Button type="submit" className="rounded-xl">Save All Settings</Button>
      </form>

      <CustomDomainsPanel />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Notification Event Templates ({templates.length})</h2>
          <div className="divide-y max-h-72 overflow-y-auto text-xs">
            {templates.map((t) => (
              <div key={t.id} className="py-2.5">
                <p className="font-bold text-slate-800">{t.name} ({t.eventKey})</p>
                <p className="text-slate-500">{t.titleTpl}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">System Audit Logs</h2>
          <div className="divide-y max-h-72 overflow-y-auto text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="py-2 flex justify-between">
                <span><b>{a.action}</b> · {a.entityType} ({a.actor?.email || 'System'})</span>
                <span className="text-slate-400">{new Date(a.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
