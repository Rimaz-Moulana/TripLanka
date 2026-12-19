'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Menu from 'lucide-react/icons/menu';
import X from 'lucide-react/icons/x';
import Phone from 'lucide-react/icons/phone';
import Globe from 'lucide-react/icons/globe';
import ChevronDown from 'lucide-react/icons/chevron-down';
import Compass from 'lucide-react/icons/compass';
import User from 'lucide-react/icons/user';
import LogOut from 'lucide-react/icons/log-out';
import { Button } from '@/components/ui/button';
import BookingModal from '@/components/ui/BookingModal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/providers/AuthProvider';
import { usePlatform } from '@/components/providers/PlatformProvider';

const FALLBACK_NAV = [
  { key: 'pub_home', label: 'Home', href: '/' },
  { key: 'pub_tours', label: 'Tours', href: '/tours' },
  { key: 'pub_destinations', label: 'Destinations', href: '/destinations' },
  { key: 'pub_services', label: 'Services', href: '/services' },
  { key: 'pub_about', label: 'About Us', href: '/about' },
  { key: 'pub_contact', label: 'Contact', href: '/contact' },
];

const Navbar = ({ forceSolid = false }: { forceSolid?: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { menus, branding, general, currencies, displayCurrency, setDisplayCurrency } = usePlatform();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    const handleOpenBookingModal = () => setIsBookingModalOpen(true);

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('openBookingModal', handleOpenBookingModal);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('openBookingModal', handleOpenBookingModal);
    };
  }, []);

  const headerMenus = menus.filter((m) => m.menuGroup === 'public_header');
  const navLinks = headerMenus.length > 0 ? headerMenus : FALLBACK_NAV;
  const solid = forceSolid || scrolled || pathname !== '/';

  const portalHref = user?.roles.some((r) =>
    ['SUPER_ADMIN', 'ADMIN', 'TRAVEL_MANAGER', 'TRAVEL_COORDINATOR', 'FINANCE_OFFICER', 'CUSTOMER_SUPPORT'].includes(r),
  )
    ? '/admin'
    : user?.roles.includes('DRIVER')
    ? '/driver'
    : '/portal';

  const portalLabel =
    portalHref === '/admin' ? 'Admin Console' : portalHref === '/driver' ? 'Driver Portal' : 'Traveler Portal';

  const siteName = (branding.siteName || general.applicationName || 'TRIPLANKA').toUpperCase();

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b no-print',
        solid
          ? 'bg-white/95 backdrop-blur-md border-border/60 py-3 shadow-sm'
          : 'bg-transparent border-transparent py-5',
      )}
    >
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="group flex items-center space-x-2 shrink-0">
            <div className="p-1.5 rounded-xl bg-gradient-to-tr from-primary to-secondary text-white shadow-sm">
              <Compass className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <span
              className={cn(
                'text-xl md:text-2xl font-black tracking-tighter transition-colors',
                solid ? 'text-primary' : 'text-white',
              )}
            >
              {siteName}
            </span>
          </Link>

          <div className="hidden lg:flex items-center space-x-7">
            {navLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                className={cn(
                  'text-sm font-medium transition-colors',
                  solid
                    ? pathname === link.href
                      ? 'text-primary font-semibold'
                      : 'text-slate-700 hover:text-primary'
                    : 'text-white/90 hover:text-white',
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden lg:flex items-center space-x-3">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={(triggerProps) => (
                  <button
                    {...triggerProps}
                    className={cn(
                      'inline-flex items-center justify-center rounded-lg text-xs font-semibold h-9 px-2.5 gap-1 transition-colors',
                      solid ? 'text-slate-700 hover:bg-slate-100' : 'text-white hover:bg-white/10',
                    )}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{displayCurrency}</span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                )}
              />
              <DropdownMenuContent align="end">
                {(currencies.length > 0
                  ? currencies
                  : [{ code: 'USD' }, { code: 'LKR' }, { code: 'EUR' }, { code: 'GBP' }, { code: 'AUD' }]
                ).map((c) => (
                  <DropdownMenuItem key={c.code} onClick={() => setDisplayCurrency(c.code)}>
                    {c.code}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {user ? (
              <>
                <Link href={portalHref}>
                  <Button variant={solid ? 'outline' : 'secondary'} size="sm" className="rounded-full gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    {portalLabel}
                  </Button>
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    router.push('/');
                  }}
                  title="Sign out"
                  className={cn(
                    'p-2 rounded-full transition-colors',
                    solid ? 'text-slate-600 hover:bg-slate-100' : 'text-white hover:bg-white/10',
                  )}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'rounded-full font-semibold',
                    solid ? 'text-slate-700 hover:text-primary' : 'text-white hover:bg-white/10',
                  )}
                >
                  Sign In
                </Button>
              </Link>
            )}

            <Button
              onClick={() => setIsBookingModalOpen(true)}
              className={cn('rounded-full px-5', !solid && 'bg-white text-primary hover:bg-white/90 border-none')}
            >
              Plan Trip
            </Button>
          </div>

          <button
            aria-label="Toggle Menu"
            className={cn('lg:hidden p-2 rounded-md', solid ? 'text-slate-800' : 'text-white')}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="lg:hidden bg-white border-b shadow-lg">
          <div className="flex flex-col space-y-3 p-6">
            {navLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                className="text-base font-medium text-slate-800 hover:text-primary"
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 border-t flex flex-col space-y-3">
              <div className="flex items-center space-x-2 text-primary font-bold text-sm">
                <Phone className="w-4 h-4" />
                <span>{general.phone || '+94 77 123 4567'}</span>
              </div>
              {user ? (
                <Link href={portalHref} onClick={() => setIsOpen(false)}>
                  <Button variant="outline" className="w-full rounded-full">
                    {portalLabel}
                  </Button>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setIsOpen(false)}>
                    <Button variant="outline" className="w-full rounded-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setIsOpen(false)}>
                    <Button variant="secondary" className="w-full rounded-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}
              <Button
                onClick={() => {
                  setIsOpen(false);
                  setIsBookingModalOpen(true);
                }}
                className="w-full rounded-full"
              >
                Plan Your Sri Lanka Trip
              </Button>
            </div>
          </div>
        </div>
      )}

      <BookingModal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} />
    </nav>
  );
};

export default Navbar;
