'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { XIcon } from '@/components/icons';
import {
  DISPUTES_DATA,
  FEDERATION_DATA,
  SOCIETIES_DATA,
  WORKERS_DATA,
} from '@/data/mock-data';
import { getDisputes, getWorkers, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatINR, formatIndianNumber, formatLakhs } from '@/lib/format';
import type { DisputeRecord, SocietyRecord, WorkerProfile } from '@/types/platform';

export default function FederationSocietiesPage() {
  const [adminName, setAdminName] = useState('Karnataka Apex Federation');
  const [workers, setWorkers] = useState<WorkerProfile[]>(WORKERS_DATA);
  const [disputes, setDisputes] = useState<DisputeRecord[]>(DISPUTES_DATA);
  const [selectedSociety, setSelectedSociety] = useState<SocietyRecord | null>(null);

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

  const getSocietyOpenDisputes = (society: SocietyRecord): number => {
    const liveMatching = disputes.filter((d) => d.cooperativeId === society.id);
    if (liveMatching.length > 0) {
      return liveMatching.filter((d) => d.status !== 'RESOLVED').length;
    }
    return society.openDisputes;
  };

  const columns: Column<SocietyRecord>[] = [
    {
      header: 'Society Name & Registration',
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
      header: 'Artisans (On Duty / Total)',
      accessor: (row) => (
        <div>
          <span className="font-bold text-slate-900">
            {formatIndianNumber(row.activeWorkers)} / {formatIndianNumber(row.totalWorkers)}
          </span>
          <span className="text-[10px] text-slate-600 block">
            {row.activeBookings} active dispatch slots
          </span>
        </div>
      ),
    },
    {
      header: 'Monthly Turnover & Reserve',
      accessor: (row) => (
        <div>
          <span className="font-bold text-slate-900">{formatLakhs(row.monthlyRevenue)}</span>
          <span className="text-[10px] text-[#047857] block font-semibold">
            Reserve: {formatINR(row.reserveBalance)}
          </span>
        </div>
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
    {
      header: 'Inspect',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => setSelectedSociety(row)}
          className="px-3 py-1 rounded bg-[#0E2150] text-white text-[11px] font-bold hover:bg-[#1A3470]"
        >
          Audit Details
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout
      role="FEDERATION_ADMIN"
      userName={adminName}
      userSubtitle={FEDERATION_DATA.name}
      title="Member Cooperative Societies Registry"
      subtitle={`Pilot cohort: 4 district societies shown (${FEDERATION_DATA.totalSocieties} affiliated statewide under ${FEDERATION_DATA.name}).`}
    >
      <DataTable
        title="District Cooperative Society Audit Ledger"
        subtitle="Inspect statutory reserve balances, active artisan ratios, and grievance posture."
        columns={columns}
        data={SOCIETIES_DATA}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.name} ${row.registrationNumber} ${row.district} ${row.state}`
        }
        searchPlaceholder="Search society name, district, reg #..."
      />

      {selectedSociety && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-500">
                  {selectedSociety.registrationNumber}
                </span>
                <h3 className="font-heading font-bold text-lg text-[#0E2150]">
                  {selectedSociety.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSociety(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">District &amp; State</span>
                <strong className="text-slate-900">
                  {selectedSociety.district}, {selectedSociety.state}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Monthly Turnover</span>
                <strong className="text-slate-900">
                  {formatLakhs(selectedSociety.monthlyRevenue)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Welfare Reserve Balance</span>
                <strong className="text-[#047857]">
                  {formatINR(selectedSociety.reserveBalance)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Sampled Roster Records</span>
                <strong className="text-slate-900">
                  {workers.filter((w) => w.cooperativeId === selectedSociety.id).length} artisans in
                  audit sample
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <Link
                href="/federation/worker-verification"
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-[#0E2150] hover:bg-slate-50"
              >
                Open KYC Queue
              </Link>
              <Link
                href="/society/dashboard"
                className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold"
              >
                View Branch Operations
              </Link>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
