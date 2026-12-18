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
  RupeeIcon,
  ShieldCheckIcon,
  UserCheckIcon,
} from '@/components/icons';
import {
  DISPUTES_DATA,
  FEDERATION_DATA,
  SOCIETIES_DATA,
  WORKERS_DATA,
} from '@/data/mock-data';
import { getDisputes, getWorkers, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatIndianNumber, formatLakhs } from '@/lib/format';
import type { DisputeRecord, SocietyRecord, WorkerProfile } from '@/types/platform';

export default function FederationOverviewPage() {
  const fed = FEDERATION_DATA;
  const [adminName, setAdminName] = useState('Karnataka Apex Federation');
  const [workers, setWorkers] = useState<WorkerProfile[]>(WORKERS_DATA);
  const [disputes, setDisputes] = useState<DisputeRecord[]>(DISPUTES_DATA);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      setAdminName(
        session.role === 'FEDERATION_ADMIN' ? session.name : 'Karnataka Apex Federation'
      );
      setWorkers(getWorkers());
      setDisputes(getDisputes());
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const pendingKycCount = workers.filter(
    (w) => w.verificationStatus === 'PENDING' || w.verificationStatus === 'UNDER_REVIEW'
  ).length;

  const rates = SOCIETIES_DATA.map((s) => s.verifiedRate);
  const minVerifiedRate = Math.min(...rates).toFixed(1);
  const maxVerifiedRate = Math.max(...rates).toFixed(1);

  const getSocietyOpenDisputes = (society: SocietyRecord): number => {
    const liveMatching = disputes.filter((d) => d.cooperativeId === society.id);
    if (liveMatching.length > 0) {
      return liveMatching.filter((d) => d.status !== 'RESOLVED').length;
    }
    return society.openDisputes;
  };

  const societyColumns: Column<SocietyRecord>[] = [
    {
      header: 'Society Name & Reg',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.name}</p>
          <p className="text-[10px] text-slate-600 font-mono">{row.registrationNumber}</p>
        </div>
      ),
    },
    {
      header: 'District',
      accessor: (row) => <span className="font-medium text-slate-800">{row.district}</span>,
    },
    {
      header: 'Registered Artisans',
      accessor: (row) => (
        <div>
          <span className="font-bold text-slate-900">
            {formatIndianNumber(row.totalWorkers)}
          </span>
          <span className="text-[10px] text-slate-600 block">
            {formatIndianNumber(row.activeWorkers)} on duty
          </span>
        </div>
      ),
    },
    {
      header: 'Monthly Volume',
      accessor: (row) => (
        <span className="font-bold text-slate-900">{formatLakhs(row.monthlyRevenue)}</span>
      ),
    },
    {
      header: 'KYC Verified Rate',
      accessor: (row) => (
        <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-[#047857] border border-emerald-200 text-xs font-bold">
          {row.verifiedRate}%
        </span>
      ),
    },
    {
      header: 'Open Disputes',
      accessor: (row) => {
        const count = getSocietyOpenDisputes(row);
        return (
          <div className="flex items-center gap-2">
            <StatusBadge status={count > 0 ? 'OPEN' : 'RESOLVED'} />
            <span className="font-bold text-slate-800">{count}</span>
          </div>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      role="FEDERATION_ADMIN"
      userName={adminName}
      userSubtitle={fed.name}
      title="Apex Cooperative Federation Governance"
      subtitle={`Multi-tenant supervision across ${fed.totalSocieties} affiliated societies and ${formatIndianNumber(fed.totalWorkers)} guild artisans.`}
      actions={
        <Link
          href="/federation/worker-verification"
          className="px-4 py-2 rounded-lg bg-[#0E2150] text-white text-xs font-bold hover:bg-[#1A3470] transition flex items-center gap-1.5 shadow-xs"
        >
          <UserCheckIcon className="w-4 h-4" />
          <span>KYC Verification Queue ({pendingKycCount} Pending)</span>
        </Link>
      }
    >
      {/* 1. Statewide Apex KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Affiliated Societies"
          value={fed.totalSocieties}
          subtext="4 active pilot societies shown below"
          icon={<BuildingIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Total State Guild Artisans"
          value={formatIndianNumber(fed.totalWorkers)}
          subtext={`${minVerifiedRate}%–${maxVerifiedRate}% KYC verified • ${pendingKycCount} pending`}
          icon={<UsersIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Statewide Wage Disbursements"
          value={formatLakhs(fed.totalDisbursement)}
          subtext="0% middleman commission"
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Audit Compliance Score"
          value={`${fed.complianceScore}%`}
          subtext="DPDPA & 1% statutory reserve verified"
          icon={<ShieldCheckIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      {/* 2. Member Societies DataTable */}
      <DataTable
        title="Pilot Cohort: Audited Member Cooperative Societies"
        subtitle={`Showing 4 active pilot societies (${fed.totalSocieties} total affiliated under ${fed.name})`}
        columns={societyColumns}
        data={SOCIETIES_DATA}
        rowKey={(row) => row.id}
        searchValue={(row) => `${row.name} ${row.registrationNumber} ${row.district} ${row.state}`}
        searchPlaceholder="Search society name, district, registration #..."
      />
    </DashboardLayout>
  );
}
