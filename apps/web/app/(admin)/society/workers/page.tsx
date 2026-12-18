'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { StarIcon, CheckCircleIcon } from '@/components/icons';
import { DEFAULT_SOCIETY_ID, SOCIETIES_DATA, WORKERS_DATA } from '@/data/mock-data';
import {
  getWorkers,
  subscribePlatform,
  toggleWorkerAvailability,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import type { SocietyRecord, WorkerProfile } from '@/types/platform';

export default function SocietyWorkersPage() {
  const [society, setSociety] = useState<SocietyRecord>(SOCIETIES_DATA[0]);
  const [adminName, setAdminName] = useState('Bangalore South Operations');
  const [branchWorkers, setBranchWorkers] = useState<WorkerProfile[]>(
    WORKERS_DATA.filter((w) => w.cooperativeId === DEFAULT_SOCIETY_ID)
  );
  const [tab, setTab] = useState('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);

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
      setBranchWorkers(getWorkers({ cooperativeId: resolvedSociety.id }));
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const isPendingReview = (w: WorkerProfile) =>
    w.verificationStatus === 'PENDING' || w.verificationStatus === 'UNDER_REVIEW';

  const verifiedWorkers = branchWorkers.filter((w) => w.verificationStatus === 'VERIFIED');
  const pendingWorkers = branchWorkers.filter(isPendingReview);
  const rejectedWorkers = branchWorkers.filter((w) => w.verificationStatus === 'REJECTED');

  const filteredWorkers = branchWorkers.filter((w) => {
    if (tab === 'VERIFIED') return w.verificationStatus === 'VERIFIED';
    if (tab === 'PENDING') return isPendingReview(w);
    if (tab === 'REJECTED') return w.verificationStatus === 'REJECTED';
    return true;
  });

  const handleToggleShift = (worker: WorkerProfile) => {
    const updated = toggleWorkerAvailability(worker.id);
    if (updated) {
      setFeedback(
        `${updated.fullName} is now ${updated.isAvailable ? 'ONLINE (On Duty)' : 'OFFLINE'}.`
      );
    }
  };

  const columns: Column<WorkerProfile>[] = [
    {
      header: 'Artisan Name',
      accessor: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#0E2150] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
            {row.fullName.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-slate-900">{row.fullName}</p>
            <p className="text-[10px] text-slate-600">{row.phone}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Trade Guild',
      accessor: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.category}</p>
          <p className="text-[10px] text-slate-600">{row.nsqfLevel}</p>
        </div>
      ),
    },
    {
      header: 'Availability',
      accessor: (row) => <StatusBadge status={row.isAvailable ? 'ONLINE' : 'OFFLINE'} />,
    },
    {
      header: 'Rating',
      accessor: (row) => (
        <div className="flex items-center gap-1 font-bold text-slate-800">
          <StarIcon className="w-3.5 h-3.5 text-amber-500" />
          <span>{row.rating > 0 ? row.rating : 'New'}</span>
        </div>
      ),
    },
    {
      header: 'Completed Jobs',
      accessor: (row) => <span className="font-semibold text-slate-900">{row.completedJobs}</span>,
    },
    {
      header: 'KYC Status',
      accessor: (row) => <StatusBadge status={row.verificationStatus} />,
    },
    {
      header: 'Shift Action',
      accessor: (row) =>
        row.verificationStatus === 'VERIFIED' ? (
          <button
            type="button"
            onClick={() => handleToggleShift(row)}
            className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#0E2150] transition"
          >
            {row.isAvailable ? 'Set Offline' : 'Set On Duty'}
          </button>
        ) : (
          <span className="text-[11px] text-slate-500">Awaiting Apex KYC</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      role="SOCIETY_ADMIN"
      userName={adminName}
      userSubtitle={society.name}
      title="Registered Artisans Roster"
      subtitle={`Cooperative guild membership for ${society.name} (${society.registrationNumber}), scoped via tenant RLS.`}
    >
      {feedback && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircleIcon className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-800 font-bold hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <DataTable
        title="Branch Artisan Directory"
        subtitle={`Showing ${branchWorkers.length} sampled roster artisans belonging exclusively to ${society.name}.`}
        columns={columns}
        data={filteredWorkers}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.fullName} ${row.phone} ${row.category} ${row.nsqfLevel} ${
            row.isAvailable ? 'ON DUTY ONLINE' : 'OFFLINE'
          } ${row.verificationStatus}`
        }
        filterTabs={[
          { label: 'All Artisans', value: 'ALL', count: branchWorkers.length },
          { label: 'Verified & Active', value: 'VERIFIED', count: verifiedWorkers.length },
          { label: 'Pending KYC Review', value: 'PENDING', count: pendingWorkers.length },
          ...(rejectedWorkers.length > 0
            ? [{ label: 'Rejected', value: 'REJECTED', count: rejectedWorkers.length }]
            : []),
        ]}
        activeTab={tab}
        onTabChange={setTab}
        searchPlaceholder="Search artisan name, trade, ON DUTY, status..."
      />
    </DashboardLayout>
  );
}
