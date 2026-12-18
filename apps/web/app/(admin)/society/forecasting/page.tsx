'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TrendingUpIcon, UsersIcon, ShieldCheckIcon } from '@/components/icons';
import { DEFAULT_SOCIETY_ID, SOCIETIES_DATA } from '@/data/mock-data';
import { getSession, subscribeAuth } from '@/data/auth-store';
import type { SocietyRecord } from '@/types/platform';

interface TradeProjection {
  trade: string;
  today: number;
  peak: number;
  recommendedWorkers: number;
  confidence: string;
  note: string;
}

const TRADE_PROJECTIONS: TradeProjection[] = [
  {
    trade: 'Electricians',
    today: 18,
    peak: 28,
    recommendedWorkers: 28,
    confidence: '94%',
    note: 'High AC servicing & MCB load demand expected in Bellandur tech corridor',
  },
  {
    trade: 'Plumbers',
    today: 14,
    peak: 24,
    recommendedWorkers: 24,
    confidence: '91%',
    note: 'Overhead tank cleanups and sanitary valve replacements',
  },
  {
    trade: 'Home Cleaners',
    today: 10,
    peak: 22,
    recommendedWorkers: 22,
    confidence: '96%',
    note: 'Pre-festival weekend apartment restoration surge',
  },
  {
    trade: 'Elder & Patient Caregivers',
    today: 6,
    peak: 8,
    recommendedWorkers: 8,
    confidence: '98%',
    note: 'Stable recurring elder-care shift assignments',
  },
];

export default function SocietyForecastingPage() {
  const [society, setSociety] = useState<SocietyRecord>(SOCIETIES_DATA[0]);
  const [adminName, setAdminName] = useState('Bangalore South Operations');
  const [simulateOffline, setSimulateOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const targetSocietyId =
        session.role === 'SOCIETY_ADMIN' && session.cooperativeId
          ? session.cooperativeId
          : DEFAULT_SOCIETY_ID;
      const resolvedSociety =
        SOCIETIES_DATA.find((s) => s.id === targetSocietyId) || SOCIETIES_DATA[0];
      setSociety(resolvedSociety);
      setAdminName(
        session.role === 'SOCIETY_ADMIN' ? session.name : 'Bangalore South Operations'
      );
    };

    sync();
    return subscribeAuth(sync);
  }, []);

  const totalToday = TRADE_PROJECTIONS.reduce((sum, item) => sum + item.today, 0);
  const totalPeak = TRADE_PROJECTIONS.reduce((sum, item) => sum + item.peak, 0);
  const totalRecommended = TRADE_PROJECTIONS.reduce(
    (sum, item) => sum + item.recommendedWorkers,
    0
  );

  return (
    <DashboardLayout
      role="SOCIETY_ADMIN"
      userName={adminName}
      userSubtitle={society.name}
      title="AI Demand & Staffing Forecasting"
      subtitle="Read-only advisory demand forecasts up to 5 days ahead (FastAPI AI microservice — Rule A3)."
      actions={
        <button
          type="button"
          onClick={() => setSimulateOffline((prev) => !prev)}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition ${
            simulateOffline
              ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
              : 'bg-white border-slate-200 text-[#0E2150] hover:bg-slate-50'
          }`}
        >
          {simulateOffline
            ? 'Restore Forecasting Service'
            : 'Simulate AI Service Offline (Rule A3)'}
        </button>
      }
    >
      {simulateOffline && (
        <div
          role="status"
          className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 space-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <strong className="font-heading text-sm">
              Forecasting Microservice Offline — Deterministic Platform Unaffected
            </strong>
            <StatusBadge status="ACTIVE" />
          </div>
          <p className="text-amber-900">
            Per Architecture Rule A3, AI forecasting is strictly advisory. PostGIS{' '}
            <code className="font-mono font-semibold">ST_DWithin</code> worker matching and job
            dispatch continue operating 100% normally without AI dependency.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Weekend Forecast Surge"
          value="+65% Demand"
          subtext={`Peak Saturday: ${totalPeak} jobs (vs ${totalToday} today)`}
          icon={<TrendingUpIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Recommended On-Duty Artisans"
          value={`${totalRecommended} Workers`}
          subtext="28 Elec • 24 Plumb • 22 Clean • 8 Care"
          icon={<UsersIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Deterministic Match Fallback"
          value={simulateOffline ? 'Rule A3 Verified' : 'Rule A3 Active'}
          subtext="Zero AI gatekeeping or auto-assignment"
          icon={<ShieldCheckIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-heading font-bold text-base text-[#0E2150]">
              5-Day Trade-Wise Demand Projections (4 v1 Guild Trades)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Advisory features: historical booking frequency, local festival calendars, and seasonal demand. Reconciled with Saturday peak ({totalPeak} jobs).
            </p>
          </div>
          <StatusBadge status={simulateOffline ? 'OFFLINE' : 'ONLINE'} />
        </div>

        <div className="space-y-4">
          {TRADE_PROJECTIONS.map((item) => (
            <div
              key={item.trade}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <h4 className="font-heading font-bold text-sm text-[#0E2150]">{item.trade}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{item.note}</p>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-xs shrink-0">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Today
                  </span>
                  <strong className="text-slate-900">{item.today} jobs</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Saturday Peak
                  </span>
                  <strong className="text-[#047857] font-bold">{item.peak} jobs</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Staffing Target
                  </span>
                  <strong className="text-slate-900">{item.recommendedWorkers} artisans</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Confidence
                  </span>
                  <strong className="text-[#0E2150]">
                    {simulateOffline ? 'Cached' : item.confidence}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
