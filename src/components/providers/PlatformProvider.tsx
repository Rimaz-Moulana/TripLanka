'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { CurrencyItem, MenuDef, ModuleDef } from '@/lib/types';

export interface GeneralSettings {
  applicationName?: string;
  tagline?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  baseCurrency?: string;
  displayCurrency?: string;
  timezone?: string;
  dateFormat?: string;
  language?: string;
  socialLinks?: { facebook?: string; instagram?: string; twitter?: string };
}

export interface BrandingSettings {
  siteName?: string;
  siteTagline?: string;
  logoUrl?: string;
  faviconUrl?: string;
  footerTagline?: string;
  footerCopyright?: string;
}

export interface ThemeSettings {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  sandSurfaceColor?: string;
  defaultMode?: 'light' | 'dark';
  allowUserModeToggle?: boolean;
}

export interface MaintenanceSettings {
  enabled?: boolean;
  message?: string;
}

interface PlatformContextValue {
  modules: ModuleDef[];
  menus: MenuDef[];
  currencies: CurrencyItem[];
  displayCurrency: string;
  setDisplayCurrency: (code: string) => void;
  general: GeneralSettings;
  branding: BrandingSettings;
  theme: ThemeSettings;
  maintenance: MaintenanceSettings;
  isLoaded: boolean;
  isModuleEnabled: (key: string) => boolean;
  refreshBootstrap: () => Promise<void>;
}

const DEFAULT_GENERAL: GeneralSettings = {
  applicationName: 'TripLanka',
  tagline: 'Discover Paradise in Sri Lanka',
  email: 'hello@triplanka.com',
  phone: '+94 77 123 4567',
  whatsapp: '+94756001237',
  address: '123 Galle Road, Colombo 03, Sri Lanka',
  baseCurrency: 'LKR',
  displayCurrency: 'USD',
};

const DEFAULT_BRANDING: BrandingSettings = {
  siteName: 'TripLanka',
  siteTagline: 'Sri Lanka Private Tours & Fleet',
  footerTagline: 'Your gateway to discovering the wonders of Sri Lanka.',
  footerCopyright: 'TripLanka Tours & Travels (Pvt) Ltd. All rights reserved.',
};

const PlatformContext = createContext<PlatformContextValue>({
  modules: [],
  menus: [],
  currencies: [],
  displayCurrency: 'USD',
  setDisplayCurrency: () => {},
  general: DEFAULT_GENERAL,
  branding: DEFAULT_BRANDING,
  theme: {},
  maintenance: {},
  isLoaded: false,
  isModuleEnabled: () => true,
  refreshBootstrap: async () => {},
});

function applyThemeCss(theme: ThemeSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme.primaryColor) root.style.setProperty('--primary', theme.primaryColor);
  if (theme.secondaryColor) root.style.setProperty('--secondary', theme.secondaryColor);
  if (theme.accentColor) root.style.setProperty('--tl-gold', theme.accentColor);
  if (theme.sandSurfaceColor) root.style.setProperty('--tl-sand', theme.sandSurfaceColor);
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [modules, setModules] = useState<ModuleDef[]>([]);
  const [menus, setMenus] = useState<MenuDef[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([]);
  const [displayCurrency, setDisplayCurrencyState] = useState<string>('USD');
  const [general, setGeneral] = useState<GeneralSettings>(DEFAULT_GENERAL);
  const [branding, setBranding] = useState<BrandingSettings>(DEFAULT_BRANDING);
  const [theme, setTheme] = useState<ThemeSettings>({});
  const [maintenance, setMaintenance] = useState<MaintenanceSettings>({});
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshBootstrap = useCallback(async () => {
    try {
      const [boot, curr] = await Promise.all([
        apiFetch<{
          modules: ModuleDef[];
          menus: MenuDef[];
          settings: Record<string, unknown>;
        }>('/metadata/bootstrap'),
        apiFetch<CurrencyItem[]>('/settings/currencies'),
      ]);

      setModules(boot.data.modules ?? []);
      setMenus(boot.data.menus ?? []);
      setCurrencies(curr.data ?? []);

      const gen = (boot.data.settings?.general as GeneralSettings) || DEFAULT_GENERAL;
      const brd = (boot.data.settings?.branding as BrandingSettings) || DEFAULT_BRANDING;
      const thm = (boot.data.settings?.theme as ThemeSettings) || {};
      const mnt = (boot.data.settings?.maintenance as MaintenanceSettings) || {};

      setGeneral({ ...DEFAULT_GENERAL, ...gen });
      setBranding({ ...DEFAULT_BRANDING, ...brd });
      setTheme(thm);
      setMaintenance(mnt);
      applyThemeCss(thm);

      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('tl_display_currency');
        if (saved) setDisplayCurrencyState(saved);
        else if (gen.displayCurrency) setDisplayCurrencyState(gen.displayCurrency);

        if (brd.siteName) {
          document.title = `${brd.siteName}${brd.siteTagline ? ` | ${brd.siteTagline}` : ''}`;
        }
      }
    } catch {
      // Keep safe defaults if API is temporarily unavailable
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const setDisplayCurrency = useCallback((code: string) => {
    setDisplayCurrencyState(code);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tl_display_currency', code);
    }
  }, []);

  const isModuleEnabled = useCallback(
    (key: string) => {
      if (modules.length === 0) return true;
      const found = modules.find((m) => m.key === key);
      return found ? found.isEnabled : true;
    },
    [modules],
  );

  return (
    <PlatformContext.Provider
      value={{
        modules,
        menus,
        currencies,
        displayCurrency,
        setDisplayCurrency,
        general,
        branding,
        theme,
        maintenance,
        isLoaded,
        isModuleEnabled,
        refreshBootstrap,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  return useContext(PlatformContext);
}
