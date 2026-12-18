'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { FEDERATION_DATA } from '@/data/mock-data';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatIndianNumber, formatLakhs } from '@/lib/format';
import type { FederationSummary } from '@/types/platform';

export default function SuperAdminFederationsPage() {
  const [adminName, setAdminName] = useState('Platform Compliance Officer');
  const [adminSubtitle, setAdminSubtitle] = useState('Multi-Tenant RLS & Infra Audit');

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      if (session.role === 'SUPER_ADMIN') {
        setAdminName(session.name);
        setAdminSubtitle(session.subtitle);
      }
    };

    sync();
    return subscribeAuth(sync);
  }, []);

  const columns: Column<FederationSummary>[] = [
    {
      header: 'Federation Name',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.name}</p>
          <p className="text-[10px] font-mono text-slate-600">{row.id}</p>
        </div>
      ),
    },
    {
      header: 'State',
      accessor: (row) => <span className="font-medium text-slate-800">{row.state}</span>,
    },
    {
      header: 'Member Societies',
      accessor: (row) => (
        <span className="font-bold text-slate-900">
          {formatIndianNumber(row.totalSocieties)}
        </span>
      ),
    },
    {
      header: 'Affiliated Artisans',
      accessor: (row) => (
        <span className="font-bold text-slate-900">
          {formatIndianNumber(row.totalWorkers)}
        </span>
      ),
    },
    {
      header: 'Completed Jobs',
      accessor: (row) => (
        <span className="font-semibold text-slate-800">
          {formatIndianNumber(row.totalJobs)}
        </span>
      ),
    },
    {
      header: 'Total Disbursement',
      accessor: (row) => (
        <span className="font-bold text-[#047857]">
          {formatLakhs(row.totalDisbursement)}
        </span>
      ),
    },
    {
      header: 'Compliance',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#0E2150]">{row.complianceScore}%</span>
          <StatusBadge status="VERIFIED" />
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      role="SUPER_ADMIN"
      userName={adminName}
      userSubtitle={adminSubtitle}
      title="State Apex Federations Registry"
      subtitle="Top of tenancy hierarchy: Federation → Cooperative Society → Worker."
    >
      <DataTable
        title="State Apex Federations"
        subtitle="v1 pilot scope: 1 State Apex Federation supervising district cooperative societies."
        columns={columns}
        data={[FEDERATION_DATA]}
        rowKey={(row) => row.id}
        searchValue={(row) => `${row.id} ${row.name} ${row.state}`}
        searchPlaceholder="Search federations..."
      />
    </DashboardLayout>
  );
}
