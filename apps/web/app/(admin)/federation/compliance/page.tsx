'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ShieldCheckIcon, RupeeIcon, CheckCircleIcon } from '@/components/icons';
import { FEDERATION_DATA, WELFARE_SCHEMES } from '@/data/mock-data';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatIndianNumber } from '@/lib/format';

interface ComplianceAuditRow {
  id: string;
  control: string;
  desc: string;
  ruleRef: string;
  status: 'VERIFIED';
}

const COMPLIANCE_AUDITS: ComplianceAuditRow[] = [
  {
    id: 'AUD-01',
    control: 'Statutory 1% Welfare Reserve Allocation',
    desc: `All ${FEDERATION_DATA.totalSocieties} affiliated societies maintain ring-fenced accounts allocating 1% of job margin with 0% deduction from worker wages.`,
    ruleRef: 'Karnataka Cooperative Societies Act, 1959',
    status: 'VERIFIED',
  },
  {
    id: 'AUD-02',
    control: 'DPDPA 2023 Aadhaar Masking & Data Consent',
    desc: 'MinIO object storage retains only masked PDF assets with signed affirmative consent timestamps.',
    ruleRef: 'Rule A6 & Rule S7',
    status: 'VERIFIED',
  },
  {
    id: 'AUD-03',
    control: 'Razorpay Payment Gateway Interface Isolation',
    desc: 'Gateway adapter is swappable without modifying core cooperative settlement logic.',
    ruleRef: 'Rule A4 & Rule A5',
    status: 'VERIFIED',
  },
  {
    id: 'AUD-04',
    control: 'PostGIS Deterministic Matching Independence',
    desc: 'Platform dispatches 100% normally even if AI forecasting service is offline.',
    ruleRef: 'Rule A2 & Rule A3',
    status: 'VERIFIED',
  },
];

export default function FederationCompliancePage() {
  const [adminName, setAdminName] = useState('Karnataka Apex Federation');
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      setAdminName(
        session.role === 'FEDERATION_ADMIN' ? session.name : 'Karnataka Apex Federation'
      );
    };

    sync();
    return subscribeAuth(sync);
  }, []);

  const pmsbyScheme = WELFARE_SCHEMES[0];
  const pmsbyCoveragePct = (
    (pmsbyScheme.enrolledWorkers / FEDERATION_DATA.totalWorkers) *
    100
  ).toFixed(1);

  const handleExportAudit = () => {
    const headers = ['Audit ID', 'Control', 'Reference', 'Status', 'Description'];
    const rows = COMPLIANCE_AUDITS.map((a) => [
      a.id,
      `"${a.control}"`,
      `"${a.ruleRef}"`,
      a.status,
      `"${a.desc.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'bharatgig-federation-compliance-audit.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    setExportMessage('Exported statewide compliance audit ledger CSV.');
  };

  const columns: Column<ComplianceAuditRow>[] = [
    {
      header: 'Audit ID',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">{row.id}</span>
      ),
    },
    {
      header: 'Regulatory Control',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.control}</p>
          <p className="text-[11px] text-slate-600 mt-0.5">{row.desc}</p>
        </div>
      ),
    },
    {
      header: 'Statutory / Rule Ref',
      accessor: (row) => (
        <span className="font-medium text-slate-700 text-xs">{row.ruleRef}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <DashboardLayout
      role="FEDERATION_ADMIN"
      userName={adminName}
      userSubtitle={FEDERATION_DATA.name}
      title="Statewide Compliance & Fair Wage Auditing"
      subtitle={`Statutory oversight across ${FEDERATION_DATA.name}: wage distributions, social security coverage, and data isolation.`}
    >
      {exportMessage && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900"
        >
          <span className="font-semibold">{exportMessage}</span>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="text-emerald-800 font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Statewide Wage Compliance"
          value="100.0%"
          subtext="Zero below-minimum-wage jobs recorded"
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Multi-Tenant RLS Status"
          value="100% Isolated"
          subtext="Rule T1: DB-level Row-Level Security active"
          icon={<ShieldCheckIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="PMSBY Insurance Coverage"
          value={`${pmsbyCoveragePct}%`}
          subtext={`${formatIndianNumber(pmsbyScheme.enrolledWorkers)} of ${formatIndianNumber(FEDERATION_DATA.totalWorkers)} artisans covered`}
          icon={<CheckCircleIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      <DataTable
        title="State Cooperative Regulatory Audits"
        subtitle="Verification criteria mandated under the Karnataka Cooperative Societies Act, 1959."
        columns={columns}
        data={COMPLIANCE_AUDITS}
        rowKey={(row) => row.id}
        searchValue={(row) => `${row.id} ${row.control} ${row.ruleRef} ${row.desc}`}
        searchPlaceholder="Search compliance controls or rules..."
        actions={
          <button
            type="button"
            onClick={handleExportAudit}
            className="px-3.5 py-1.5 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] text-white text-xs font-bold whitespace-nowrap transition"
          >
            Export Audit CSV
          </button>
        }
      />
    </DashboardLayout>
  );
}
