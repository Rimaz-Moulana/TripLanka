'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Compass from 'lucide-react/icons/compass';
import LayoutDashboard from 'lucide-react/icons/layout-dashboard';
import Plane from 'lucide-react/icons/plane';
import FileText from 'lucide-react/icons/file-text';
import CalendarCheck from 'lucide-react/icons/calendar-check';
import User from 'lucide-react/icons/user';
import LogOut from 'lucide-react/icons/log-out';
import PlusCircle from 'lucide-react/icons/plus-circle';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/portal', label: 'Overview', icon: LayoutDashboard },
  { href: '/portal/requests', label: 'Travel Requests', icon: Plane },
  { href: '/portal/quotations', label: 'Quotations', icon: FileText },
  { href: '/portal/bookings', label: 'My Trips & Payments', icon: CalendarCheck },
  { href: '/portal/profile', label: 'Profile & Support', icon: User },
];

export default function TravelerPortalLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isLoading, user, pathname, router]);

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f8f5ef] text-slate-600">Loading Traveler Portal...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f8f5ef] flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0 no-print">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-black text-xl tracking-tight">
            <Compass className="w-6 h-6 text-sky-400" />
            <span>TRIPLANKA</span>
          </Link>
        </div>

        <div className="p-4 border-b border-white/10">
          <p className="text-xs text-slate-400 uppercase font-semibold">Traveler Portal</p>
          <p className="font-bold text-sm truncate mt-0.5">{user.firstName} {user.lastName}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== '/portal' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  active ? 'bg-primary text-white' : 'text-slate-300 hover:bg-white/10',
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/portal/requests/new"
            className="flex items-center gap-2 mt-4 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-secondary text-white hover:bg-secondary/90"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Plan New Trip</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Link href="/" className="block text-xs text-slate-400 hover:text-white">
            ← Back to Public Website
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

      <main className="flex-1 p-5 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
