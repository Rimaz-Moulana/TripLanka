'use client';

import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePlatform } from '@/components/providers/PlatformProvider';
import type { FormDefinition, ModuleDef } from '@/lib/types';
import { StatusBadge } from '@/components/metadata/StatusBadge';

export default function AdminMetadataEnginePage() {
  const { refreshBootstrap } = usePlatform();
  const [modules, setModules] = useState<ModuleDef[]>([]);
  const [forms, setForms] = useState<FormDefinition[]>([]);
  const [workflows, setWorkflows] = useState<Array<{ id: string; key: string; name: string; initialStatus: string; transitions: Array<{ fromStatus: string; toStatus: string; actionLabel: string }> }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; entityType: string; entityKey: string; action: string; createdAt: string }>>([]);

  const [newMod, setNewMod] = useState({ key: '', name: '', category: 'Custom', description: '' });
  const [fieldTargetModule, setFieldTargetModule] = useState('travel_requests');
  const [newField, setNewField] = useState({ fieldKey: '', label: '', fieldType: 'text', isRequired: false, optionsCsv: '' });

  const [selectedFormKey, setSelectedFormKey] = useState('travel_request_intake');
  const [formFieldDraft, setFormFieldDraft] = useState({ fieldKey: '', label: '', fieldType: 'text', section: 'Custom Fields', isRequired: false });

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [m, f, w, a] = await Promise.all([
      apiFetch<ModuleDef[]>('/metadata/modules'),
      apiFetch<FormDefinition[]>('/metadata/forms'),
      apiFetch<typeof workflows>('/metadata/workflows'),
      apiFetch<typeof auditLogs>('/metadata/audit-logs'),
    ]);
    setModules(m.data ?? []);
    setForms(f.data ?? []);
    setWorkflows(w.data ?? []);
    setAuditLogs(a.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleModule = async (key: string, current: boolean) => {
    await apiFetch(`/metadata/modules/${key}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ isEnabled: !current }),
    });
    setMsg(`Module "${key}" ${!current ? 'enabled' : 'disabled'}.`);
    await load();
    await refreshBootstrap();
  };

  const createModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/metadata/modules', {
        method: 'POST',
        body: JSON.stringify({ ...newMod, isEnabled: true }),
      });
      setMsg(`Dynamic module "${newMod.name}" created.`);
      setNewMod({ key: '', name: '', category: 'Custom', description: '' });
      await load();
      await refreshBootstrap();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const addModuleField = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const options = newField.optionsCsv
        ? newField.optionsCsv.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;
      await apiFetch(`/metadata/modules/${fieldTargetModule}/fields`, {
        method: 'POST',
        body: JSON.stringify({
          fieldKey: newField.fieldKey,
          label: newField.label,
          fieldType: newField.fieldType,
          isRequired: newField.isRequired,
          options,
        }),
      });
      setMsg(`Added field "${newField.label}" to module "${fieldTargetModule}".`);
      setNewField({ fieldKey: '', label: '', fieldType: 'text', isRequired: false, optionsCsv: '' });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const addFormField = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = forms.find((f) => f.key === selectedFormKey);
    if (!form) return;
    const nextFields = [
      ...form.fields,
      {
        fieldKey: formFieldDraft.fieldKey,
        label: formFieldDraft.label,
        fieldType: formFieldDraft.fieldType as FormDefinition['fields'][number]['fieldType'],
        section: formFieldDraft.section,
        colSpan: 1,
        isRequired: formFieldDraft.isRequired,
        isVisible: true,
        isReadOnly: false,
        sortOrder: form.fields.length + 1,
      },
    ];
    await apiFetch('/metadata/forms', {
      method: 'POST',
      body: JSON.stringify({
        key: form.key,
        moduleKey: form.moduleKey,
        name: form.name,
        description: form.description || undefined,
        submitLabel: form.submitLabel,
        fields: nextFields,
      }),
    });
    setMsg(`Dynamic form "${form.name}" updated & published (v${form.version + 1}).`);
    setFormFieldDraft({ fieldKey: '', label: '', fieldType: 'text', section: 'Custom Fields', isRequired: false });
    await load();
  };

  const rollbackForm = async (form: FormDefinition) => {
    if (form.version <= 1) return;
    await apiFetch('/metadata/rollback', {
      method: 'POST',
      body: JSON.stringify({ entityType: 'form', entityKey: form.key, version: form.version - 1 }),
    });
    setMsg(`Rolled back "${form.name}" to version ${form.version - 1}.`);
    await load();
  };

  const activeForm = forms.find((f) => f.key === selectedFormKey);

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Metadata-Driven Configuration Engine</h1>
        <p className="text-sm text-slate-600">
          Enable/disable modules, define dynamic module fields, customize forms & validation rules, inspect workflows, and rollback versions.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      {/* Modules Toggle & Creation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border p-6 space-y-4">
          <h2 className="font-bold text-lg">Platform Modules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {modules.map((m) => (
              <div key={m.key} className="p-4 rounded-2xl border bg-slate-50 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500">{m.key} · {m.fields?.length || 0} custom fields</p>
                </div>
                <Button
                  size="sm"
                  variant={m.isEnabled ? 'default' : 'outline'}
                  onClick={() => toggleModule(m.key, m.isEnabled)}
                  className="rounded-xl text-xs"
                >
                  {m.isEnabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={createModule} className="bg-white rounded-3xl border p-6 space-y-3 h-fit">
          <h2 className="font-bold text-lg">Create Dynamic Module</h2>
          <Input required placeholder="Key (lowercase_snake)" value={newMod.key} onChange={(e) => setNewMod({ ...newMod, key: e.target.value })} />
          <Input required placeholder="Display Name" value={newMod.name} onChange={(e) => setNewMod({ ...newMod, name: e.target.value })} />
          <Input placeholder="Category (e.g. Operations)" value={newMod.category} onChange={(e) => setNewMod({ ...newMod, category: e.target.value })} />
          <Input placeholder="Description" value={newMod.description} onChange={(e) => setNewMod({ ...newMod, description: e.target.value })} />
          <Button type="submit" className="w-full rounded-xl gap-1"><Plus className="w-4 h-4" /> Create Module</Button>
        </form>
      </div>

      {/* Dynamic Form Builder & Module Fields */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">Dynamic Form Definitions</h2>
            {activeForm && activeForm.version > 1 && (
              <Button size="sm" variant="outline" onClick={() => rollbackForm(activeForm)} className="rounded-xl gap-1 text-xs">
                <RotateCcw className="w-3.5 h-3.5" /> Rollback v{activeForm.version - 1}
              </Button>
            )}
          </div>
          <select value={selectedFormKey} onChange={(e) => setSelectedFormKey(e.target.value)} className="w-full h-10 rounded-md border px-3 text-sm">
            {forms.map((f) => <option key={f.key} value={f.key}>{f.name} (v{f.version})</option>)}
          </select>

          {activeForm && (
            <div className="space-y-2 max-h-56 overflow-y-auto border rounded-xl p-3 bg-slate-50 text-xs">
              {activeForm.fields.map((f) => (
                <div key={f.fieldKey} className="flex items-center justify-between py-1 border-b border-slate-200/70">
                  <span><b>{f.label}</b> ({f.fieldKey})</span>
                  <span className="text-slate-500">{f.fieldType} {f.isRequired ? '· Required' : ''}</span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={addFormField} className="space-y-2 pt-2 border-t">
            <p className="text-xs font-bold uppercase text-slate-400">Append Dynamic Field to Selected Form</p>
            <div className="grid grid-cols-2 gap-2">
              <Input required placeholder="fieldKey" value={formFieldDraft.fieldKey} onChange={(e) => setFormFieldDraft({ ...formFieldDraft, fieldKey: e.target.value })} />
              <Input required placeholder="Field Label" value={formFieldDraft.label} onChange={(e) => setFormFieldDraft({ ...formFieldDraft, label: e.target.value })} />
              <select value={formFieldDraft.fieldType} onChange={(e) => setFormFieldDraft({ ...formFieldDraft, fieldType: e.target.value })} className="h-9 rounded-md border px-2 text-xs">
                {['text', 'textarea', 'number', 'select', 'date', 'boolean', 'email', 'phone'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <label className="flex items-center gap-2 text-xs font-medium px-2">
                <input type="checkbox" checked={formFieldDraft.isRequired} onChange={(e) => setFormFieldDraft({ ...formFieldDraft, isRequired: e.target.checked })} />
                Mandatory
              </label>
            </div>
            <Button type="submit" size="sm" className="rounded-xl">Add Field & Publish Form</Button>
          </form>
        </div>

        <form onSubmit={addModuleField} className="bg-white rounded-3xl border p-6 space-y-3 h-fit">
          <h2 className="font-bold text-lg">Configure Module Custom Field</h2>
          <select value={fieldTargetModule} onChange={(e) => setFieldTargetModule(e.target.value)} className="w-full h-10 rounded-md border px-3 text-sm">
            {modules.map((m) => <option key={m.key} value={m.key}>{m.name} ({m.key})</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <Input required placeholder="fieldKey" value={newField.fieldKey} onChange={(e) => setNewField({ ...newField, fieldKey: e.target.value })} />
            <Input required placeholder="Label" value={newField.label} onChange={(e) => setNewField({ ...newField, label: e.target.value })} />
            <select value={newField.fieldType} onChange={(e) => setNewField({ ...newField, fieldType: e.target.value })} className="h-10 rounded-md border px-3 text-sm">
              {['text', 'textarea', 'number', 'select', 'boolean', 'date'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <Input placeholder="Options (comma-sep)" value={newField.optionsCsv} onChange={(e) => setNewField({ ...newField, optionsCsv: e.target.value })} />
          </div>
          <Button type="submit" variant="secondary" className="rounded-xl">Save Module Field</Button>
        </form>
      </div>

      {/* Workflows & Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Configured Workflows</h2>
          {workflows.map((wf) => (
            <div key={wf.id} className="space-y-2">
              <p className="font-semibold text-sm">{wf.name} ({wf.transitions.length} transitions)</p>
              <div className="flex flex-wrap gap-1.5">
                {wf.transitions.map((t, i) => (
                  <span key={i} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-700">
                    {t.fromStatus} → {t.toStatus}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Metadata Configuration Audit History</h2>
          <div className="divide-y max-h-56 overflow-y-auto text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="py-2 flex justify-between">
                <span><b>{a.entityType}</b> · {a.entityKey}</span>
                <StatusBadge status={a.action} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
