'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RupeeIcon, CheckCircleIcon, ShieldCheckIcon } from '@/components/icons';
import { BOOKINGS_DATA, WELFARE_SCHEMES, WORKERS_DATA } from '@/data/mock-data';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { getWorkerById, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatDate, formatINR } from '@/lib/format';
import type { BookingRecord, WorkerProfile } from '@/types/platform';

export default function WorkerEarningsPage() {
  const [worker, setWorker] = useState<WorkerProfile>(WORKERS_DATA[0]);
  const [bookings, setBookings] = useState<BookingRecord[]>(BOOKINGS_DATA);
  const [activeTab, setActiveTab] = useState('ALL');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const workerId =
        session.role === 'WORKER' && session.workerId
          ? session.workerId
          : WORKERS_DATA[0].id;
      setWorker(getWorkerById(workerId) || WORKERS_DATA[0]);
      setBookings(getBookings());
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

  const workerBookings = bookings.filter((b) => b.workerId === worker.id);

  const filteredBookings = workerBookings.filter((b) => {
    if (activeTab === 'PAID') return b.isPaid || b.paymentStatus === 'COMPLETED';
    if (activeTab === 'PENDING') return !b.isPaid && b.paymentStatus !== 'COMPLETED';
    return true;
  });

  const paidBookings = workerBookings.filter(
    (b) => b.isPaid || b.paymentStatus === 'COMPLETED'
  );
  const pendingBookings = workerBookings.filter(
    (b) => !b.isPaid && b.paymentStatus !== 'COMPLETED' && b.status !== 'CANCELLED'
  );

  const settledTotal = paidBookings.reduce((sum, b) => sum + b.amount, 0);
  const pendingTotal = pendingBookings.reduce((sum, b) => sum + b.amount, 0);
  const reserveContributionTotal = workerBookings.reduce(
    (sum, b) => sum + b.welfareReserveAmount,
    0
  );

  const healthFundScheme = WELFARE_SCHEMES.find((s) => s.id === 'sch-02');

  const handleDownloadStatement = () => {
    const headers = [
      'Disbursement Ref',
      'Job ID',
      'Date',
      'Service Rendered',
      'Gross Wage (INR)',
      'Platform Fee (INR)',
      'Society Welfare Reserve 1% (INR)',
      'Net Worker Payout (INR)',
      'Payment Status',
    ];
    const rows = workerBookings.map((b) => [
      `TXN-PAY-${b.id}`,
      b.id,
      b.scheduledDate,
      `"${b.serviceName.replace(/"/g, '""')}"`,
      String(b.amount),
      String(b.platformFee),
      String(b.welfareReserveAmount),
      String(b.amount),
      b.paymentStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bharatgig-payouts-${worker.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExportNotice(`Downloaded payout ledger CSV (${workerBookings.length} entries).`);
  };

  const columns: Column<BookingRecord>[] = [
    {
      header: 'Disbursement Ref',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">TXN-PAY-{row.id}</span>
      ),
    },
    {
      header: 'Service & Date',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[11px] text-slate-600">
            {formatDate(row.scheduledDate)} • {row.paymentMethod}
          </p>
        </div>
      ),
    },
    {
      header: 'Gross Wage',
      accessor: (row) => (
        <span className="font-semibold text-slate-800">{formatINR(row.amount)}</span>
      ),
    },
    {
      header: 'Platform Fee (0%)',
      accessor: (row) => (
        <span className="text-[#047857] font-bold">{formatINR(row.platformFee, { decimals: 2 })}</span>
      ),
    },
    {
      header: 'Society Reserve (1%)',
      accessor: (row) => (
        <div>
          <span className="font-semibold text-slate-800">
            {formatINR(row.welfareReserveAmount, { decimals: 2 })}
          </span>
          <span className="block text-[10px] text-slate-500">Funded by Society</span>
        </div>
      ),
    },
    {
      header: 'Net Payout (100%)',
      accessor: (row) => (
        <span className="font-bold text-[#047857]">{formatINR(row.amount)}</span>
      ),
    },
    {
      header: 'Payout Status',
      accessor: (row) => <StatusBadge status={row.paymentStatus} />,
    },
  ];

  return (
    <DashboardLayout
      role="WORKER"
      userName={worker.fullName}
      userSubtitle={`${worker.category} • ${worker.cooperativeName}`}
      title="Earnings & Bank Dispatches"
      subtitle="Direct UPI settlements with 0% aggregator commission deductions."
    >
      {exportNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900"
        >
          <span className="font-semibold">{exportNotice}</span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="text-emerald-800 font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Settled Ledger Payouts"
          value={formatINR(settledTotal)}
          subtext={`${paidBookings.length} disbursed • ${formatINR(pendingTotal)} pending`}
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Platform Commissions Deducted"
          value={formatINR(0, { decimals: 2 })}
          subtext="Cooperative 0% commission guarantee"
          icon={<ShieldCheckIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Society Welfare Reserve (1%)"
          value={formatINR(reserveContributionTotal, { decimals: 2 })}
          subtext={
            healthFundScheme
              ? '1% of job margin • 0% deducted from worker'
              : '1% society reserve contribution'
          }
          icon={<CheckCircleIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Monthly Guild Earnings"
          value={formatINR(worker.monthlyEarnings)}
          subtext={`${worker.completedJobs} lifetime verified jobs`}
          icon={<RupeeIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      <DataTable
        title="Direct Payout Transaction Statements"
        subtitle="100% of customer labour fare goes directly to your bank; 1% society reserve is allocated without deducting worker wages."
        columns={columns}
        data={filteredBookings}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `TXN-PAY-${row.id} ${row.id} ${row.serviceName} ${row.paymentStatus} ${row.paymentMethod}`
        }
        searchPlaceholder="Search TXN-PAY ref, job ID, service, status..."
        filterTabs={[
          { label: 'All Transactions', value: 'ALL', count: workerBookings.length },
          { label: 'Disbursed', value: 'PAID', count: paidBookings.length },
          {
            label: 'Pending Settlement',
            value: 'PENDING',
            count: workerBookings.length - paidBookings.length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        actions={
          <button
            type="button"
            onClick={handleDownloadStatement}
            className="px-3 py-1.5 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] text-white text-xs font-bold whitespace-nowrap transition"
          >
            Export CSV Statement
          </button>
        }
      />
    </DashboardLayout>
  );
}
