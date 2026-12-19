export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
}

export interface ModuleFieldDef {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  placeholder?: string | null;
  helpText?: string | null;
  isRequired: boolean;
  isVisible: boolean;
  sortOrder: number;
  options?: Array<string | { label: string; value: string }> | null;
  validationRules?: Record<string, unknown> | null;
  defaultValue?: unknown;
}

export interface ModuleDef {
  id?: string;
  key: string;
  name: string;
  description?: string | null;
  category: string;
  icon?: string | null;
  isEnabled: boolean;
  fields: ModuleFieldDef[];
}

export interface FormFieldDef {
  id?: string;
  fieldKey: string;
  label: string;
  fieldType: 'text' | 'textarea' | 'number' | 'select' | 'multiselect' | 'date' | 'boolean' | 'email' | 'phone' | 'json';
  placeholder?: string | null;
  helpText?: string | null;
  section?: string | null;
  colSpan: number;
  isRequired: boolean;
  isVisible: boolean;
  isReadOnly: boolean;
  sortOrder: number;
  options?: Array<string | { label: string; value: string }> | null;
  validationRules?: Record<string, unknown> | null;
  conditionalRule?: Record<string, unknown> | null;
  defaultValue?: unknown;
}

export interface FormDefinition {
  id: string;
  key: string;
  moduleKey: string;
  name: string;
  description?: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  version: number;
  submitLabel: string;
  layout: { columns?: number };
  fields: FormFieldDef[];
}

export interface MenuDef {
  id: string;
  menuGroup: string;
  key: string;
  label: string;
  href: string;
  icon?: string | null;
  moduleKey?: string | null;
  requiredPermission?: string | null;
  allowedRoles: string[];
  sortOrder: number;
  isVisible: boolean;
}

export interface CurrencyItem {
  code: string;
  name: string;
  symbol: string;
  isBase: boolean;
  isActive: boolean;
  exchangeRates: Array<{ rateToLkr: string | number }>;
}

export interface DestinationItem {
  id: string;
  slug: string;
  name: string;
  province?: string | null;
  region?: string | null;
  summary: string;
  description: string;
  imageUrl: string;
  highlights: string[];
  bestSeason?: string | null;
  isFeatured: boolean;
  attractions?: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    estimatedHours?: string | number | null;
    entryFeeLkr?: string | number | null;
  }>;
}

export interface TourPackageItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  durationDays: number;
  durationLabel: string;
  basePriceUsd: string | number;
  basePriceLkr: string | number;
  imageUrl: string;
  summary: string;
  description: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  isFeatured: boolean;
  isPublished: boolean;
}
