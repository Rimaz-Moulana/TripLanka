'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  CalendarCheck,
  Car,
  Compass,
  Globe,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  Settings,
  Sliders,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { usePlatform } from '@/components/providers/PlatformProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Compass,
  Map,
  MapPin,
  Car,
  UserCheck,
  CalendarCheck,
  Wallet,
  Globe,
  BarChart3,
  Users,
  Sliders,
  Settings,
};

const FALLBACK_ADMIN_MENU = [
  { key: 'adm_overview', label: 'Overview', href: '/admin', icon: 'LayoutDashboard' },
  { key: 'adm_requests', label: 'Travel Requests', href: '/admin/requests', icon: 'Compass' },
  { key: 'adm_itineraries', label: 'Itineraries', href: '/admin/itineraries', icon: 'Map' },
  { key: 'adm_destinations', label: 'Destinations & Packages', href: '/admin/destinations', icon: 'MapPin' },
  { key: 'adm_vehicles', label: 'Fleet Vehicles', href: '/admin/vehicles', icon: 'Car' },
  { key: 'adm_drivers', label: 'Drivers', href: '/admin/drivers', icon: 'UserCheck' },
  { key: 'adm_quotations', label: 'Quotations & Bookings', href: '/admin/bookings', icon: 'CalendarCheck' },
  { key: 'adm_finance', label: 'Finance & Payments', href: '/admin/finance', icon: 'Wallet' },
  { key: 'adm_cms', label: 'Website CMS', href: '/admin/cms', icon: 'Globe' },
  { key: 'adm_reports', label: 'Reports & Analytics', href: '/admin/reports', icon: 'BarChart3' },
  { key: 'adm_users', label: 'Users & Roles', href: '/admin/users', icon: 'Users' },
  { key: 'adm_metadata', label: 'Metadata Engine', href: '/admin/metadata', icon: 'Sliders' },
  { key: 'adm_settings', label: 'Settings & Audit', href: '/admin/settings', icon: 'Settings' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const { menus, branding, displayCurrency, setDisplayCurrency, currencies } = usePlatform();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = user?.roles.some((r) =>
    ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT', 'TOUR_GUIDE'].includes(r),
  );

  useEffect(() => {
    if (!isLoading && (!user || !isStaff)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isLoading, user, isStaff, pathname, router]);

  if (isLoading || !user || !isStaff) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">Loading Operations Console...</div>;
  }

  const adminMenus = menus.filter((m) => m.menuGroup === 'admin_sidebar');
  const navItems = adminMenus.length > 0 ? adminMenus : FALLBACK_ADMIN_MENU;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <aside
        className={cn(
          'w-full lg:w-64 bg-slate-950 text-white flex flex-col shrink-0 no-print',
          mobileOpen ? 'block' : 'hidden lg:flex',
        )}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2 font-black text-lg tracking-tight">
            <Compass className="w-6 h-6 text-sky-400" />
            <span>{(branding.siteName || 'TRIPLANKA').toUpperCase()} OPS</span>
          </Link>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-white/10">
          <p className="text-xs font-semibold text-white truncate">{user.firstName} {user.lastName}</p>
          <p className="text-[11px] text-sky-300 font-medium truncate">{user.roles.join(', ')}</p>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = (item.icon && ICON_MAP[item.icon]) || LayoutDashboard;
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                  active ? 'bg-primary text-white shadow' : 'text-slate-300 hover:bg-white/10',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Link href="/" className="block text-xs text-slate-400 hover:text-white">
            ← Public Website
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-white/10 px-2"
          >
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-600 hidden sm:inline">
              Sri Lanka Travel & Fleet Control Panel
            </span>
          </div>
          <div className="flex items-center gap-3">
            <select
              aria-label="Display currency"
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold"
            >
              {(currencies.length > 0 ? currencies : [{ code: 'USD' }, { code: 'LKR' }, { code: 'EUR' }, { code: 'GBP' }]).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
