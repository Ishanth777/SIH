'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { HeartPulseIcon, ShieldCheckIcon, RupeeIcon } from '@/components/icons';
import {
  DEFAULT_SOCIETY_ID,
  FEDERATION_DATA,
  SOCIETIES_DATA,
  WELFARE_SCHEMES,
  WORKERS_DATA,
} from '@/data/mock-data';
import {
  getWorkerWelfareEnrollments,
  getWorkers,
  subscribePlatform,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatINR, formatIndianNumber } from '@/lib/format';
import type { SocietyRecord, WelfareScheme, WorkerProfile } from '@/types/platform';

interface BranchSchemeRow extends WelfareScheme {
  branchSampleEnrolled: number;
  branchSampleTotal: number;
}

export default function SocietyWelfarePage() {
  const [society, setSociety] = useState<SocietyRecord>(SOCIETIES_DATA[0]);
  const [adminName, setAdminName] = useState('Bangalore South Operations');
  const [branchWorkers, setBranchWorkers] = useState<WorkerProfile[]>(
    WORKERS_DATA.filter((w) => w.cooperativeId === DEFAULT_SOCIETY_ID)
  );
  const [schemeRows, setSchemeRows] = useState<BranchSchemeRow[]>(() =>
    WELFARE_SCHEMES.map((s) => ({
      ...s,
      branchSampleEnrolled: 0,
      branchSampleTotal: WORKERS_DATA.filter((w) => w.cooperativeId === DEFAULT_SOCIETY_ID).length,
    }))
  );
  const [enrolledSampleWorkers, setEnrolledSampleWorkers] = useState(3);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const targetSocietyId =
        session.role === 'SOCIETY_ADMIN' && session.cooperativeId
          ? session.cooperativeId
          : DEFAULT_SOCIETY_ID;
      const resolvedSociety =
        SOCIETIES_DATA.find((s) => s.id === targetSocietyId) || SOCIETIES_DATA[0];
      const workersInBranch = getWorkers({ cooperativeId: resolvedSociety.id });

      let workersWithAnyEnrollment = 0;
      const enrollmentsByWorker = workersInBranch.map((w) => {
        const list = getWorkerWelfareEnrollments(w.id).filter(
          (entry) => entry.status === 'ACTIVE'
        );
        if (list.length > 0) workersWithAnyEnrollment += 1;
        return list;
      });

      const computedRows: BranchSchemeRow[] = WELFARE_SCHEMES.map((scheme) => ({
        ...scheme,
        branchSampleEnrolled: enrollmentsByWorker.filter((list) =>
          list.some((entry) => entry.schemeId === scheme.id)
        ).length,
        branchSampleTotal: workersInBranch.length,
      }));

      setSociety(resolvedSociety);
      setAdminName(
        session.role === 'SOCIETY_ADMIN' ? session.name : 'Bangalore South Operations'
      );
      setBranchWorkers(workersInBranch);
      setEnrolledSampleWorkers(workersWithAnyEnrollment);
      setSchemeRows(computedRows);
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const branchTargetCoverage = ((society.activeWorkers / society.totalWorkers) * 100).toFixed(1);
  const sampleCoverage =
    branchWorkers.length > 0
      ? ((enrolledSampleWorkers / branchWorkers.length) * 100).toFixed(1)
      : '0.0';

  const columns: Column<BranchSchemeRow>[] = [
    {
      header: 'Scheme Name',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.name}</p>
          <span className="text-[10px] text-[#047857] font-bold uppercase">{row.category}</span>
        </div>
      ),
    },
    {
      header: 'Benefit & Coverage',
      accessor: (row) => <span className="text-slate-700 text-xs">{row.coverage}</span>,
    },
    {
      header: 'Society Contribution',
      accessor: (row) => <span className="text-slate-600 text-xs">{row.premium}</span>,
    },
    {
      header: 'Branch Roster Enrolled',
      accessor: (row) => (
        <span className="font-bold text-[#0E2150]">
          {row.branchSampleEnrolled} / {row.branchSampleTotal} sampled
        </span>
      ),
    },
    {
      header: 'Statewide Enrolled (Fed.)',
      accessor: (row) => (
        <div>
          <span className="font-bold text-slate-900">
            {formatIndianNumber(row.enrolledWorkers)} Artisans
          </span>
          <span className="block text-[10px] text-slate-500">
            Across {FEDERATION_DATA.totalSocieties} federation societies
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'OFFLINE'} />,
    },
  ];

  return (
    <DashboardLayout
      role="SOCIETY_ADMIN"
      userName={adminName}
      userSubtitle={society.name}
      title="Society Welfare Reserve Fund"
      subtitle={`Branch social security reserve for ${society.name}, backed by ${FEDERATION_DATA.name}.`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Branch Reserve Fund Balance"
          value={formatINR(society.reserveBalance)}
          subtext="Audited 1% statutory cooperative reserve"
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Branch Welfare Enrollment"
          value={`${society.activeWorkers} / ${society.totalWorkers}`}
          subtext={`${branchTargetCoverage}% branch target • ${enrolledSampleWorkers}/${branchWorkers.length} roster sampled (${sampleCoverage}%)`}
          icon={<ShieldCheckIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Emergency Grants Disbursed"
          value="14 Claims"
          subtext="Zero unresolved medical claims"
          icon={<HeartPulseIcon className="w-5 h-5 text-rose-600" />}
        />
      </div>

      <DataTable
        title="Branch & Federation Welfare Programs"
        subtitle={`Comparing ${society.name} sampled roster against ${FEDERATION_DATA.name} statewide totals (${formatIndianNumber(FEDERATION_DATA.totalWorkers)} workers).`}
        columns={columns}
        data={schemeRows}
        rowKey={(row) => row.id}
        searchValue={(row) => `${row.name} ${row.category} ${row.coverage} ${row.premium}`}
        searchPlaceholder="Search welfare schemes..."
      />
    </DashboardLayout>
  );
}
