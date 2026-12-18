'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AuthSession, Role } from '../../types/platform';
import { getInitials } from '../../lib/format';
import {
  DEFAULT_DEMO_SESSIONS,
  getSession,
  hasExplicitSession,
  subscribeAuth,
} from '../../data/auth-store';
import {
  getLiveCounts,
  subscribePlatform,
  type PlatformLiveCounts,
} from '../../data/platform-store';
import { subscribeBookings } from '../../data/bookings-store';
import {
  HomeIcon,
  CompassIcon,
  ClipboardListIcon,
  CreditCardIcon,
  UserCheckIcon,
  BriefcaseIcon,
  BuildingIcon,
  ShieldAlertIcon,
  HeartPulseIcon,
  ActivityIcon,
  SparklesIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
  ShieldCheckIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  UserIcon,
  BotIcon,
} from '../icons';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badge?: string;
}

interface AppSidebarProps {
  role: Role;
  userName?: string;
  userSubtitle?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenAiAssistant?: () => void;
}

export function AppSidebar({
  role,
  userName,
  userSubtitle,
  collapsed = false,
  onToggleCollapse,
  onOpenAiAssistant,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [counts, setCounts] = useState<PlatformLiveCounts | null>(null);

  useEffect(() => {
    setMounted(true);

    const refresh = () => {
      const explicit = hasExplicitSession() ? getSession() : null;
      const effectiveSession = explicit && explicit.role === role ? explicit : DEFAULT_DEMO_SESSIONS[role];
      setSessionState(effectiveSession);
      setCounts(
        getLiveCounts({
          customerId: effectiveSession.customerId || 'c-101',
          cooperativeId: effectiveSession.cooperativeId || 'soc-blr-01',
          workerId: effectiveSession.workerId || 'w-101',
        })
      );
    };

    refresh();
    const unsubAuth = subscribeAuth(refresh);
    const unsubPlatform = subscribePlatform(refresh);
    const unsubBookings = subscribeBookings(refresh);

    return () => {
      unsubAuth();
      unsubPlatform();
      unsubBookings();
    };
  }, [role]);

  const fallbackSession = DEFAULT_DEMO_SESSIONS[role];
  const displayName = userName || session?.name || fallbackSession.name;
  const displaySubtitle = userSubtitle || session?.subtitle || fallbackSession.subtitle;

  const getRoleHome = (r: Role): string => {
    switch (r) {
      case 'CUSTOMER':
        return '/customer';
      case 'WORKER':
        return '/worker';
      case 'SOCIETY_ADMIN':
        return '/society/dashboard';
      case 'FEDERATION_ADMIN':
        return '/federation';
      case 'SUPER_ADMIN':
        return '/admin';
    }
  };

  const getNavItems = (): NavItem[] => {
    switch (role) {
      case 'CUSTOMER':
        return [
          { label: 'Overview', href: '/customer', icon: HomeIcon },
          { label: 'Explore & Book', href: '/booking', icon: CompassIcon },
          {
            label: 'My Bookings',
            href: '/customer/bookings',
            icon: ClipboardListIcon,
            badge:
              mounted && counts && counts.activeCustomerBookings > 0
                ? `${counts.activeCustomerBookings} Active`
                : undefined,
          },
          {
            label: 'Invoices & Receipts',
            href: '/customer/payments',
            icon: CreditCardIcon,
            badge:
              mounted && counts && counts.pendingCustomerPayments > 0
                ? `${counts.pendingCustomerPayments} Due`
                : undefined,
          },
          { label: 'Support & Help', href: '/customer/support', icon: HeartPulseIcon },
        ];
      case 'WORKER':
        return [
          { label: 'Artisan Hub', href: '/worker', icon: HomeIcon },
          {
            label: 'Available Jobs',
            href: '/worker/jobs',
            icon: BriefcaseIcon,
            badge:
              mounted && counts && counts.pendingWorkerOffers > 0
                ? `${counts.pendingWorkerOffers} Pending`
                : undefined,
          },
          { label: 'Earnings & Payouts', href: '/worker/earnings', icon: CreditCardIcon },
          { label: 'Welfare Schemes', href: '/worker/welfare', icon: HeartPulseIcon },
          { label: 'KYC & Profile', href: '/worker/profile', icon: UserCheckIcon },
        ];
      case 'SOCIETY_ADMIN':
        return [
          { label: 'Branch Dashboard', href: '/society/dashboard', icon: HomeIcon },
          { label: 'Artisans & Guild', href: '/society/workers', icon: UserCheckIcon },
          {
            label: 'Dispute Desk',
            href: '/society/disputes',
            icon: ShieldAlertIcon,
            badge:
              mounted && counts && counts.openDisputes > 0
                ? `${counts.openDisputes} Open`
                : undefined,
          },
          { label: 'AI Demand Forecast', href: '/society/forecasting', icon: SparklesIcon },
          { label: 'Welfare & Fund', href: '/society/welfare', icon: HeartPulseIcon },
        ];
      case 'FEDERATION_ADMIN':
        return [
          { label: 'Apex Governance', href: '/federation', icon: BuildingIcon },
          {
            label: 'KYC Verification',
            href: '/federation/worker-verification',
            icon: UserCheckIcon,
            badge:
              mounted && counts && counts.pendingKycWorkers > 0
                ? `${counts.pendingKycWorkers} Pending`
                : undefined,
          },
          { label: 'Member Societies', href: '/federation/societies', icon: BuildingIcon },
          { label: 'Compliance & Audits', href: '/federation/compliance', icon: ActivityIcon },
        ];
      case 'SUPER_ADMIN':
        return [
          { label: 'Platform Matrix', href: '/admin', icon: ActivityIcon },
          { label: 'Federation Registry', href: '/admin/federations', icon: BuildingIcon },
          { label: 'Security & RLS Architecture', href: '/admin/system', icon: ShieldCheckIcon },
        ];
    }
  };

  const navItems = getNavItems();

  const getRoleBadge = () => {
    switch (role) {
      case 'CUSTOMER':
        return { label: 'Household Member', color: 'bg-slate-100 text-slate-700 border border-slate-200' };
      case 'WORKER':
        return { label: 'Guild Artisan', color: 'bg-emerald-50 text-[#047857] border border-emerald-200' };
      case 'SOCIETY_ADMIN':
        return { label: 'Society Admin', color: 'bg-navy-50 text-[#0E2150] border border-navy-200' };
      case 'FEDERATION_ADMIN':
        return { label: 'Federation Apex', color: 'bg-amber-50 text-amber-800 border border-amber-200' };
      case 'SUPER_ADMIN':
        return { label: 'Super Admin', color: 'bg-purple-50 text-purple-800 border border-purple-200' };
    }
  };

  const roleInfo = getRoleBadge();
  const roleHomeHref = getRoleHome(role);
  const showSubtitle = displaySubtitle && displaySubtitle !== roleInfo.label;

  return (
    <>
      {/* Mobile Toggle Button */}
      <div className="lg:hidden fixed top-3 left-4 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="p-2 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50"
          aria-label="Toggle portal sidebar"
          aria-expanded={mobileOpen}
          aria-controls="portal-sidebar"
        >
          {mobileOpen ? <XIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
        </button>
      </div>

      {/* Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-900/40 z-40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="portal-sidebar"
        aria-label="Portal navigation"
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${
          collapsed ? 'w-64 lg:w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div
          className={`border-b border-slate-100 flex ${
            collapsed
              ? 'flex-col items-center justify-center gap-1.5 py-2.5 px-2'
              : 'h-16 items-center justify-between px-5'
          }`}
        >
          <Link
            href={roleHomeHref}
            onClick={() => setMobileOpen(false)}
            title="Go to Dashboard Home"
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="w-9 h-9 min-w-[2.25rem] rounded-xl bg-[#0E2150] flex items-center justify-center text-white font-bold text-sm shadow-sm hover:opacity-90 transition">
              BG
            </div>
            {!collapsed && (
              <div className="transition-opacity duration-200">
                <span className="font-heading font-black text-lg tracking-tight text-[#0E2150]">BharatGig</span>
                <span className="block text-[9px] font-bold text-[#047857] tracking-wider uppercase -mt-0.5">
                  Cooperative Portal
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Collapse / Expand Toggle Button */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRightIcon className="w-4 h-4" />
              ) : (
                <ChevronLeftIcon className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* User / Portal Role Pill */}
        <div className={`border-b border-slate-100 bg-slate-50/60 ${collapsed ? 'py-3 flex justify-center' : 'p-4'}`}>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
            <div
              className="w-9 h-9 min-w-[2.25rem] rounded-full bg-[#0E2150] text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm relative"
              title={`${displayName} (${roleInfo.label})`}
            >
              {getInitials(displayName)}
              {collapsed && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
              )}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate font-heading">{displayName}</p>
                {showSubtitle && (
                  <p className="text-[11px] text-slate-600 truncate">{displaySubtitle}</p>
                )}
              </div>
            )}
          </div>
          {!collapsed && (
            <div className="mt-2.5">
              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
          )}
        </div>

        {/* AI Assistant Quick Launcher Pill — CUSTOMER ONLY */}
        {role === 'CUSTOMER' && onOpenAiAssistant && (
          <div className={`p-2 border-b border-slate-100 ${collapsed ? 'flex justify-center' : 'px-3'}`}>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAiAssistant();
              }}
              title="Open Sahayak AI Matcher"
              className={`flex items-center ${
                collapsed
                  ? 'w-10 h-10 justify-center rounded-xl'
                  : 'w-full justify-between px-3 py-2 rounded-lg'
              } bg-gradient-to-r from-[#0E2150] to-[#1A3470] text-white shadow-sm hover:opacity-95 transition relative group`}
            >
              <BotIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              {!collapsed && (
                <span className="text-xs font-bold tracking-tight">Sahayak AI Matcher</span>
              )}
              {!collapsed && (
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  AI
                </span>
              )}
              {collapsed && (
                <span className="absolute left-full ml-3 px-2 py-1 bg-slate-900 text-white text-[11px] rounded-md whitespace-nowrap font-medium shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                  Sahayak AI Matcher
                </span>
              )}
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className={`flex-1 ${collapsed ? 'px-2 py-3' : 'px-3 py-4'} space-y-1.5 overflow-y-auto`}>
          {!collapsed && (
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Navigation
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={`relative group flex items-center ${
                  collapsed
                    ? 'w-10 h-10 mx-auto justify-center rounded-xl'
                    : 'justify-between px-3 py-2.5 rounded-lg text-xs'
                } font-medium transition-all ${
                  isActive
                    ? 'bg-[#0E2150] text-white shadow-sm font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-600'}`} />
                {!collapsed && <span className="ml-3 flex-1">{item.label}</span>}
                {!collapsed && item.badge && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-[#059669] text-white' : 'bg-[#D1FAE5] text-[#047857]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {collapsed && item.badge && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
                {collapsed && (
                  <span className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 text-white text-[11px] rounded-md whitespace-nowrap font-medium shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className={`p-2 border-t border-slate-100 space-y-1 bg-slate-50/50 ${collapsed ? 'flex flex-col items-center' : 'p-3'}`}>
          <Link
            href="/login"
            onClick={() => setMobileOpen(false)}
            className={`relative group flex items-center ${
              collapsed ? 'w-10 h-10 justify-center rounded-xl' : 'gap-3 px-3 py-2 rounded-lg text-xs'
            } font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900`}
          >
            <UserIcon className="w-4 h-4 text-slate-600 shrink-0" />
            {!collapsed && <span>Switch Role / Portal</span>}
            {collapsed && (
              <span className="absolute left-full ml-3 px-2 py-1 bg-slate-900 text-white text-[11px] rounded-md whitespace-nowrap font-medium shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                Switch Role / Portal
              </span>
            )}
          </Link>
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className={`relative group flex items-center ${
              collapsed ? 'w-10 h-10 justify-center rounded-xl' : 'gap-3 px-3 py-2 rounded-lg text-xs'
            } font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50`}
          >
            <LogOutIcon className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Public Home</span>}
            {collapsed && (
              <span className="absolute left-full ml-3 px-2 py-1 bg-slate-900 text-white text-[11px] rounded-md whitespace-nowrap font-medium shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                Public Home
              </span>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}
