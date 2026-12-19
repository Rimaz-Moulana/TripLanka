import { z } from 'zod';

export const upsertModuleSchema = z.object({
  key: z.string().trim().min(2).max(60).regex(/^[a-z0-9_]+$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  category: z.string().trim().min(2).max(50).default('Custom'),
  icon: z.string().trim().max(50).optional(),
  isEnabled: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  config: z.record(z.unknown()).default({}),
});

export const moduleFieldSchema = z.object({
  fieldKey: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_]+$/),
  label: z.string().trim().min(1).max(120),
  fieldType: z.enum(['text', 'textarea', 'number', 'select', 'multiselect', 'date', 'boolean', 'email', 'phone', 'json']),
  placeholder: z.string().max(200).optional(),
  helpText: z.string().max(300).optional(),
  isRequired: z.boolean().default(false),
  isVisible: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  options: z.array(z.union([z.string(), z.object({ label: z.string(), value: z.string() })])).optional(),
  validationRules: z.record(z.unknown()).optional(),
  defaultValue: z.unknown().optional(),
});

export const upsertFormSchema = z.object({
  key: z.string().trim().min(2).max(80).regex(/^[a-z0-9_]+$/),
  moduleKey: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(120),
  description: z.string().max(400).optional(),
  submitLabel: z.string().trim().min(1).max(60).default('Submit'),
  layout: z.record(z.unknown()).default({ columns: 2 }),
  fields: z
    .array(
      z.object({
        fieldKey: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(120),
        fieldType: z.enum(['text', 'textarea', 'number', 'select', 'multiselect', 'date', 'boolean', 'email', 'phone', 'json']),
        placeholder: z.string().max(200).optional(),
        helpText: z.string().max(300).optional(),
        section: z.string().max(80).optional(),
        colSpan: z.number().int().min(1).max(2).default(1),
        isRequired: z.boolean().default(false),
        isVisible: z.boolean().default(true),
        isReadOnly: z.boolean().default(false),
        sortOrder: z.number().int().default(0),
        options: z.array(z.union([z.string(), z.object({ label: z.string(), value: z.string() })])).optional(),
        validationRules: z.record(z.unknown()).optional(),
        conditionalRule: z.record(z.unknown()).optional(),
        defaultValue: z.unknown().optional(),
      }),
    )
    .optional(),
});

export const upsertWorkflowSchema = z.object({
  key: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(120),
  entityType: z.string().trim().min(2).max(60),
  initialStatus: z.string().trim().min(2).max(60),
  statuses: z.array(
    z.object({
      code: z.string().trim().min(1),
      label: z.string().trim().min(1),
      color: z.string().default('slate'),
      isTerminal: z.boolean().default(false),
    }),
  ),
  transitions: z
    .array(
      z.object({
        fromStatus: z.string().trim().min(1),
        toStatus: z.string().trim().min(1),
        actionLabel: z.string().trim().min(1),
        requiredPermission: z.string().optional(),
        allowedRoles: z.array(z.string()).default([]),
        requiresComment: z.boolean().default(false),
        sortOrder: z.number().int().default(0),
      }),
    )
    .optional(),
});

export const upsertMenuSchema = z.object({
  menuGroup: z.string().trim().min(2).max(50),
  key: z.string().trim().min(2).max(60),
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(200),
  icon: z.string().max(50).optional(),
  moduleKey: z.string().max(60).nullable().optional(),
  requiredPermission: z.string().max(80).nullable().optional(),
  allowedRoles: z.array(z.string()).default([]),
  sortOrder: z.number().int().default(0),
  isVisible: z.boolean().default(true),
});

export const upsertWidgetSchema = z.object({
  key: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(120),
  description: z.string().max(300).optional(),
  widgetType: z.enum(['stat_card', 'chart', 'table', 'list']),
  dataSource: z.string().trim().min(2).max(100),
  targetPortal: z.enum(['admin', 'traveler', 'driver']).default('admin'),
  colSpan: z.number().int().min(1).max(4).default(1),
  sortOrder: z.number().int().default(0),
  isVisible: z.boolean().default(true),
  allowedRoles: z.array(z.string()).default([]),
  config: z.record(z.unknown()).default({}),
});

export const upsertReportDefSchema = z.object({
  key: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(120),
  description: z.string().max(300).optional(),
  category: z.string().trim().min(2).max(60),
  dataSource: z.string().trim().min(2).max(80),
  columns: z.array(z.string()).default([]),
  filters: z.array(z.string()).default([]),
  isVisible: z.boolean().default(true),
});
