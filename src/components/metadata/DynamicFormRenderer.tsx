'use client';

import React, { useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { FormDefinition, FormFieldDef } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface DynamicFormRendererProps {
  formDef: FormDefinition;
  defaultValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void> | void;
  submitLabelOverride?: string;
  isSubmitting?: boolean;
  extraContent?: React.ReactNode;
}

function buildZodSchema(fields: FormFieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    if (!field.isVisible) continue;
    const rules = (field.validationRules || {}) as { min?: number; max?: number; pattern?: string };

    let schema: z.ZodTypeAny;
    switch (field.fieldType) {
      case 'number': {
        let numSchema = z.coerce.number({ message: `${field.label} must be a number` });
        if (typeof rules.min === 'number') numSchema = numSchema.min(rules.min);
        if (typeof rules.max === 'number') numSchema = numSchema.max(rules.max);
        schema = field.isRequired ? numSchema : numSchema.optional().or(z.literal(''));
        break;
      }
      case 'boolean':
        schema = z.boolean().default(Boolean(field.defaultValue));
        break;
      case 'multiselect':
        schema = field.isRequired
          ? z.array(z.string()).min(1, `Select at least one ${field.label}`)
          : z.array(z.string()).default([]);
        break;
      case 'email': {
        const emailS = z.string().email('Enter a valid email address');
        schema = field.isRequired ? emailS : emailS.optional().or(z.literal(''));
        break;
      }
      default: {
        let strS = z.string();
        if (field.isRequired) {
          strS = strS.min(1, `${field.label} is required`);
        }
        if (typeof rules.min === 'number') strS = strS.min(rules.min);
        if (typeof rules.max === 'number') strS = strS.max(rules.max);
        if (typeof rules.pattern === 'string') {
          strS = strS.regex(new RegExp(rules.pattern), `${field.label} format is invalid`);
        }
        schema = field.isRequired ? strS : strS.optional().default('');
        break;
      }
    }
    shape[field.fieldKey] = schema;
  }
  return z.object(shape);
}

function normalizeOptions(options: FormFieldDef['options']): Array<{ label: string; value: string }> {
  if (!Array.isArray(options)) return [];
  return options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : { label: opt.label, value: opt.value },
  );
}

export function DynamicFormRenderer({
  formDef,
  defaultValues = {},
  onSubmit,
  submitLabelOverride,
  isSubmitting = false,
  extraContent,
}: DynamicFormRendererProps) {
  const visibleFields = useMemo(
    () => [...formDef.fields].filter((f) => f.isVisible).sort((a, b) => a.sortOrder - b.sortOrder),
    [formDef.fields],
  );

  const schema = useMemo(() => buildZodSchema(visibleFields), [visibleFields]);

  const initialDefaults = useMemo(() => {
    const merged: Record<string, unknown> = {};
    for (const f of visibleFields) {
      if (defaultValues[f.fieldKey] !== undefined) {
        merged[f.fieldKey] = defaultValues[f.fieldKey];
      } else if (f.defaultValue !== undefined && f.defaultValue !== null) {
        merged[f.fieldKey] = f.defaultValue;
      } else if (f.fieldType === 'multiselect') {
        merged[f.fieldKey] = [];
      } else if (f.fieldType === 'boolean') {
        merged[f.fieldKey] = false;
      } else {
        merged[f.fieldKey] = '';
      }
    }
    return merged;
  }, [visibleFields, defaultValues]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema),
    defaultValues: initialDefaults,
  });

  const sections = useMemo(() => {
    const map = new Map<string, FormFieldDef[]>();
    for (const f of visibleFields) {
      const sec = f.section || 'General';
      const list = map.get(sec) || [];
      list.push(f);
      map.set(sec, list);
    }
    return Array.from(map.entries());
  }, [visibleFields]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {sections.map(([sectionTitle, fields]) => (
        <div key={sectionTitle} className="space-y-4">
          {sections.length > 1 && (
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              {sectionTitle}
            </h3>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map((field) => {
              const errMsg = errors[field.fieldKey]?.message as string | undefined;
              const options = normalizeOptions(field.options);

              return (
                <div key={field.fieldKey} className={cn('space-y-1.5', field.colSpan === 2 && 'md:col-span-2')}>
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <span>{field.label}</span>
                    {field.isRequired && <span className="text-red-500">*</span>}
                  </label>

                  {field.fieldType === 'textarea' ? (
                    <textarea
                      {...register(field.fieldKey)}
                      disabled={field.isReadOnly}
                      placeholder={field.placeholder || ''}
                      className="w-full min-h-[100px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                    />
                  ) : field.fieldType === 'select' ? (
                    <select
                      {...register(field.fieldKey)}
                      disabled={field.isReadOnly}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:ring-2 focus:ring-primary outline-none"
                    >
                      <option value="">Select {field.label}...</option>
                      {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.fieldType === 'multiselect' ? (
                    <Controller
                      name={field.fieldKey}
                      control={control}
                      render={({ field: ctrl }) => {
                        const selected = Array.isArray(ctrl.value) ? (ctrl.value as string[]) : [];
                        return (
                          <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                            {options.map((opt) => {
                              const active = selected.includes(opt.value);
                              return (
                                <button
                                  type="button"
                                  key={opt.value}
                                  onClick={() => {
                                    const next = active
                                      ? selected.filter((v) => v !== opt.value)
                                      : [...selected, opt.value];
                                    ctrl.onChange(next);
                                  }}
                                  className={cn(
                                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                                    active
                                      ? 'bg-primary text-white border-primary'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-primary/50',
                                  )}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        );
                      }}
                    />
                  ) : field.fieldType === 'boolean' ? (
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-white cursor-pointer">
                      <input type="checkbox" {...register(field.fieldKey)} className="w-4 h-4 accent-primary" />
                      <span className="text-sm text-slate-700">{field.helpText || field.label}</span>
                    </label>
                  ) : (
                    <Input
                      type={
                        field.fieldType === 'number'
                          ? 'number'
                          : field.fieldType === 'date'
                          ? 'date'
                          : field.fieldType === 'email'
                          ? 'email'
                          : 'text'
                      }
                      disabled={field.isReadOnly}
                      placeholder={field.placeholder || ''}
                      {...register(field.fieldKey)}
                      className="h-11 rounded-xl border-slate-200 bg-white"
                    />
                  )}

                  {field.helpText && field.fieldType !== 'boolean' && (
                    <p className="text-xs text-slate-400">{field.helpText}</p>
                  )}
                  {errMsg && <p className="text-xs text-red-600 font-medium">{errMsg}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {extraContent}

      <div className="pt-2 flex justify-end">
        <Button type="submit" disabled={isSubmitting} className="h-11 px-8 rounded-xl font-semibold">
          {isSubmitting ? 'Processing...' : submitLabelOverride || formDef.submitLabel || 'Submit'}
        </Button>
      </div>
    </form>
  );
}
