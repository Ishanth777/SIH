'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { AuthSession, Role } from '../../types/platform';
import { AppSidebar } from './AppSidebar';
import { ShieldCheckIcon, BotIcon } from '../icons';
import { LanguageSelector } from '../common/LanguageSelector';
import { WorkerRecommendationChatbot } from '../matching/WorkerRecommendationChatbot';
import { useLanguage } from '../../context/LanguageContext';
import {
  DEFAULT_DEMO_SESSIONS,
  getSession,
  hasExplicitSession,
  subscribeAuth,
} from '../../data/auth-store';

interface DashboardLayoutProps {
  role: Role;
  userName?: string;
  userSubtitle?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const ROLE_LABEL_KEYS: Record<Role, string> = {
  CUSTOMER: 'role.customer',
  WORKER: 'role.worker',
  SOCIETY_ADMIN: 'role.society',
  FEDERATION_ADMIN: 'role.federation',
  SUPER_ADMIN: 'role.admin',
};

export function DashboardLayout({
  role,
  userName,
  userSubtitle,
  title,
  subtitle,
  actions,
  children,
}: DashboardLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showAiChatbot, setShowAiChatbot] = useState(false);
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    const syncAuth = () => {
      const explicit = hasExplicitSession() ? getSession() : null;
      setSessionState(explicit && explicit.role === role ? explicit : DEFAULT_DEMO_SESSIONS[role]);
    };
    syncAuth();
    return subscribeAuth(syncAuth);
  }, [role]);

  const resolvedUserName = userName || session?.name || DEFAULT_DEMO_SESSIONS[role].name;
  const resolvedUserSubtitle = userSubtitle || session?.subtitle || DEFAULT_DEMO_SESSIONS[role].subtitle;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar with collapse toggle */}
      <AppSidebar
        role={role}
        userName={resolvedUserName}
        userSubtitle={resolvedUserSubtitle}
        collapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onOpenAiAssistant={role === 'CUSTOMER' ? () => setShowAiChatbot(true) : undefined}
      />

      {/* Main Content Area with Dynamic Padding */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 pl-16 pr-4 sm:pr-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 font-medium truncate">
              <span className="text-slate-500">{t('brand.name')}</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#0E2150] font-semibold truncate">{t(ROLE_LABEL_KEYS[role])}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Sahayak AI Quick Launcher — Customer Role Only */}
            {role === 'CUSTOMER' && (
              <button
                type="button"
                onClick={() => setShowAiChatbot(true)}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0E2150] to-[#1A3470] text-white text-xs font-bold shadow-sm hover:opacity-90 transition"
                title="Open Sahayak AI Matcher"
              >
                <BotIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>Sahayak AI</span>
              </button>
            )}

            {/* Language Selector */}
            <LanguageSelector variant="header" />

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#047857]">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-[#047857]" />
              <span>{t('status.verifiedSession')}</span>
            </div>

            <Link
              href="/login"
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
            >
              {t('nav.roleSwitcher')}
            </Link>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Header Title Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
            <div>
              <h1 className="text-2xl font-bold font-heading text-[#0E2150] tracking-tight">{title}</h1>
              {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-3">{actions}</div>}
          </div>

          {/* Child Components */}
          {children}
        </main>
      </div>

      {/* Sahayak AI Chatbot Modal — Customer Role Only */}
      {role === 'CUSTOMER' && showAiChatbot && (
        <WorkerRecommendationChatbot
          isOpen={showAiChatbot}
          onClose={() => setShowAiChatbot(false)}
        />
      )}
    </div>
  );
}
