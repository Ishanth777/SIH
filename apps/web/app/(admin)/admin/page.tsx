'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  BuildingIcon,
  UsersIcon,
  ShieldCheckIcon,
  ActivityIcon,
  RupeeIcon,
} from '@/components/icons';
import { FEDERATION_DATA, SOCIETIES_DATA } from '@/data/mock-data';
import { subscribeBookings } from '@/data/bookings-store';
import {
  getLiveCounts,
  PlatformLiveCounts,
  subscribePlatform,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatIndianNumber, formatLakhs } from '@/lib/format';
import type { SocietyRecord } from '@/types/platform';

const DEFAULT_COUNTS: PlatformLiveCounts = {
  activeCustomerBookings: 2,
  pendingCustomerPayments: 1,
  pendingWorkerOffers: 1,
  activeWorkerJobs: 1,
  pendingKycWorkers: 2,
  openDisputes: 1,
};

export default function SuperAdminPage() {
  const [adminName, setAdminName] = useState('Platform Compliance Officer');
  const [adminSubtitle, setAdminSubtitle] = useState('Multi-Tenant RLS & Infra Audit');
  const [liveCounts, setLiveCounts] = useState<PlatformLiveCounts>(DEFAULT_COUNTS);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      if (session.role === 'SUPER_ADMIN') {
        setAdminName(session.name);
        setAdminSubtitle(session.subtitle);
      }
      setLiveCounts(getLiveCounts());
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

  const rates = SOCIETIES_DATA.map((s) => s.verifiedRate);
  const minRate = Math.min(...rates).toFixed(1);
  const maxRate = Math.max(...rates).toFixed(1);

  const societyColumns: Column<SocietyRecord>[] = [
    {
      header: 'Society Name',
      accessor: (row) => (
        <div>
          <span className="font-bold text-slate-900">{row.name}</span>
          <span className="block text-[10px] font-mono text-slate-600">
            {row.registrationNumber}
          </span>
        </div>
      ),
    },
    {
      header: 'District / State',
      accessor: (row) => (
        <span className="text-slate-700">
          {row.district}, {row.state}
        </span>
      ),
    },
    {
      header: 'Federation Parent',
      accessor: (row) => <span className="text-xs text-slate-600">{row.federationName}</span>,
    },
    {
      header: 'Workers',
      accessor: (row) => (
        <span className="font-bold text-slate-900">
          {formatIndianNumber(row.totalWorkers)}
        </span>
      ),
    },
    {
      header: 'KYC Rate',
      accessor: (row) => (
        <span className="font-semibold text-[#047857]">{row.verifiedRate}%</span>
      ),
    },
    {
      header: 'RLS Policy Status',
      accessor: () => <StatusBadge status="ACTIVE" />,
    },
  ];

  return (
    <DashboardLayout
      role="SUPER_ADMIN"
      userName={adminName}
      userSubtitle={adminSubtitle}
      title="Platform Operations Matrix"
      subtitle="Global multi-tenant governance, federations, database isolation, and ecosystem health."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/federations"
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-[#0E2150] text-xs font-bold hover:bg-slate-50 transition flex items-center gap-1.5"
          >
            <BuildingIcon className="w-4 h-4" />
            <span>Federation Registry</span>
          </Link>
          <Link
            href="/admin/system"
            className="px-3 py-2 rounded-lg bg-[#0E2150] text-white text-xs font-bold hover:bg-[#1A3470] transition flex items-center gap-1.5"
          >
            <ActivityIcon className="w-4 h-4" />
            <span>Security &amp; RLS Audit</span>
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Active Federations"
          value="1 State Apex"
          subtext={FEDERATION_DATA.name}
          icon={<BuildingIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Member Societies"
          value={`${FEDERATION_DATA.totalSocieties} Registered`}
          subtext="Pilot: Bangalore, Mysore, Dharwad, Mangalore"
          icon={<BuildingIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Total Ecosystem Artisans"
          value={formatIndianNumber(FEDERATION_DATA.totalWorkers)}
          subtext={`${minRate}%–${maxRate}% KYC verified • ${liveCounts.pendingKycWorkers} pending`}
          icon={<UsersIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Statewide Disbursement"
          value={formatLakhs(FEDERATION_DATA.totalDisbursement)}
          subtext={`${formatIndianNumber(FEDERATION_DATA.totalJobs)} jobs • ${liveCounts.openDisputes} open disputes`}
          icon={<RupeeIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      <div className="rounded-xl bg-white border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#0E2150] font-semibold">
          <ShieldCheckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            PostGIS <code className="font-mono">ST_DWithin</code> geo-engine active • PostgreSQL
            Row-Level Security (`app.current_cooperative_id`) enforced across all tenant rows.
          </span>
        </div>
        <StatusBadge status="ONLINE" />
      </div>

      <DataTable
        title="Federation & Society Tenant Directory"
        subtitle={`Showing 4 pilot tenant schemas out of ${FEDERATION_DATA.totalSocieties} affiliated cooperative societies`}
        columns={societyColumns}
        data={SOCIETIES_DATA}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.name} ${row.registrationNumber} ${row.district} ${row.state} ${row.federationName}`
        }
        searchPlaceholder="Search tenant society, district, registration..."
      />
    </DashboardLayout>
  );
}
