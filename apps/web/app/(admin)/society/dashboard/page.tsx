'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable, Column } from '@/components/common/DataTable';
import {
  UsersIcon,
  BriefcaseIcon,
  RupeeIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
} from '@/components/icons';
import {
  BOOKINGS_DATA,
  DEFAULT_SOCIETY_ID,
  DISPUTES_DATA,
  SOCIETIES_DATA,
  WORKERS_DATA,
} from '@/data/mock-data';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { getDisputes, getWorkers, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatINR, formatIndianNumber, formatLakhs } from '@/lib/format';
import type {
  BookingRecord,
  DisputeRecord,
  SocietyRecord,
  WorkerProfile,
} from '@/types/platform';

const FIVE_DAY_FORECAST = [
  { day: 'Thursday (Today)', pred: '48 jobs', surge: '+12%', rec: 'Electricians on standby', isNegative: false },
  { day: 'Friday', pred: '56 jobs', surge: '+24%', rec: 'Plumbers + Cleaners', isNegative: false },
  { day: 'Saturday (Peak)', pred: '82 jobs', surge: '+65%', rec: 'Full guild on duty', isNegative: false },
  { day: 'Sunday (Peak)', pred: '79 jobs', surge: '+60%', rec: 'Deep cleaners priority', isNegative: false },
  { day: 'Monday', pred: '38 jobs', surge: '-8%', rec: 'Routine maintenance', isNegative: true },
];

export default function SocietyDashboardPage() {
  const [society, setSociety] = useState<SocietyRecord>(SOCIETIES_DATA[0]);
  const [adminName, setAdminName] = useState('Bangalore South Operations');
  const [bookings, setBookings] = useState<BookingRecord[]>(
    BOOKINGS_DATA.filter((b) => b.cooperativeId === DEFAULT_SOCIETY_ID)
  );
  const [workers, setWorkers] = useState<WorkerProfile[]>(
    WORKERS_DATA.filter((w) => w.cooperativeId === DEFAULT_SOCIETY_ID)
  );
  const [disputes, setDisputes] = useState<DisputeRecord[]>(
    DISPUTES_DATA.filter((d) => d.cooperativeId === DEFAULT_SOCIETY_ID)
  );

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
      setBookings(getBookings({ cooperativeId: resolvedSociety.id }));
      setWorkers(getWorkers({ cooperativeId: resolvedSociety.id }));
      setDisputes(getDisputes({ cooperativeId: resolvedSociety.id }));
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubBookings = subscribeBookings(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubBookings();
      unsubPlatform();
    };
  }, []);

  const openDisputesCount = disputes.filter((d) => d.status !== 'RESOLVED').length;
  const liveActiveCount = bookings.filter(
    (b) =>
      b.status === 'PENDING' ||
      b.status === 'MATCHED' ||
      b.status === 'ACCEPTED' ||
      b.status === 'IN_PROGRESS'
  ).length;
  const verifiedSampleCount = workers.filter(
    (w) => w.verificationStatus === 'VERIFIED'
  ).length;

  const columns: Column<BookingRecord>[] = [
    {
      header: 'Booking Ref',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">{row.id}</span>
      ),
    },
    {
      header: 'Service Item',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[11px] text-slate-600">
            {row.categoryLabel} • {row.urgency}
          </p>
        </div>
      ),
    },
    {
      header: 'Artisan',
      accessor: (row) => (
        <span className="font-medium text-slate-800">
          {row.workerName || 'Awaiting Match'}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessor: (row) => <span className="text-slate-700">{row.customerName}</span>,
    },
    {
      header: 'Amount',
      accessor: (row) => (
        <span className="font-bold text-slate-900">{formatINR(row.amount)}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <DashboardLayout
      role="SOCIETY_ADMIN"
      userName={adminName}
      userSubtitle={society.name}
      title="Branch Operations Desk"
      subtitle={`Administering ${formatIndianNumber(society.totalWorkers)} registered guild artisans in ${society.district}.`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/society/disputes"
            className="px-3 py-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition flex items-center gap-1.5"
          >
            <ShieldAlertIcon className="w-4 h-4" />
            <span>
              {openDisputesCount} Open Dispute{openDisputesCount === 1 ? '' : 's'}
            </span>
          </Link>
          <Link
            href="/society/forecasting"
            className="px-3 py-2 rounded-lg bg-[#0E2150] text-white text-xs font-bold hover:bg-[#1A3470] transition flex items-center gap-1.5"
          >
            <SparklesIcon className="w-4 h-4" />
            <span>AI Demand Forecast</span>
          </Link>
        </div>
      }
    >
      {/* 1. Operational KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Registered Artisans"
          value={formatIndianNumber(society.totalWorkers)}
          subtext={`${society.activeWorkers} on duty • ${verifiedSampleCount}/${workers.length} sample verified`}
          icon={<UsersIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Live Branch Dispatches"
          value={liveActiveCount}
          subtext={`${society.activeBookings} daily branch capacity • PostGIS`}
          icon={<BriefcaseIcon className="w-5 h-5 text-amber-600" />}
        />
        <StatCard
          label="Monthly Branch Volume"
          value={formatLakhs(society.monthlyRevenue)}
          subtext="0% platform cut • 1% welfare reserve"
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Aadhaar KYC Verified"
          value={`${society.verifiedRate}%`}
          subtext="Compliant with federation bylaws"
          icon={<ShieldCheckIcon className="w-5 h-5 text-emerald-600" />}
        />
      </div>

      {/* 2. AI Demand Forecasting Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SparklesIcon className="w-5 h-5 text-[#059669]" />
            <h3 className="font-heading font-bold text-base text-[#0E2150]">
              5-Day AI Demand &amp; Staffing Forecast (Bellandur / Koramangala)
            </h3>
          </div>
          <Link
            href="/society/forecasting"
            className="text-xs font-bold text-[#047857] hover:underline"
          >
            View Trade Breakdown →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {FIVE_DAY_FORECAST.map((item) => (
            <div
              key={item.day}
              className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1"
            >
              <span className="text-[10px] font-bold uppercase text-slate-600">{item.day}</span>
              <p className="text-sm font-bold text-slate-900">{item.pred}</p>
              <span
                className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  item.isNegative
                    ? 'text-slate-700 bg-slate-200'
                    : 'text-[#047857] bg-emerald-50'
                }`}
              >
                {item.surge}
              </span>
              <p className="text-[10px] text-slate-600 pt-1">{item.rec}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Recent Bookings DataTable */}
      <DataTable
        title="Live Service Requests & Dispatches"
        subtitle={`Scoped strictly to ${society.name} (${society.registrationNumber})`}
        columns={columns}
        data={bookings}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.id} ${row.serviceName} ${row.categoryLabel} ${row.workerName || 'Awaiting Match'} ${row.customerName} ${row.status}`
        }
        searchPlaceholder="Search by booking ref, trade, artisan, customer..."
      />
    </DashboardLayout>
  );
}
