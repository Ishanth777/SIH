'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { DEFAULT_DEMO_SESSIONS, getSession, subscribeAuth } from '@/data/auth-store';
import type { AuthSession, BookingRecord } from '@/types/platform';
import { PlusIcon } from '@/components/icons';
import { formatINR, getInitials } from '@/lib/format';

const ACTIVE_STATUSES = new Set([
  'PENDING',
  'MATCHED',
  'ACCEPTED',
  'IN_PROGRESS',
]);

export default function CustomerBookingsPage() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession>(DEFAULT_DEMO_SESSIONS.CUSTOMER);
  const [activeTab, setActiveTab] = useState('ALL');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      const currentSession = getSession();
      setSession(currentSession);
      const customerId = currentSession.customerId || 'c-101';
      setBookings(getBookings({ customerId }));
      setHydrated(true);
    };

    sync();
    const unsubBookings = subscribeBookings(sync);
    const unsubAuth = subscribeAuth(sync);
    return () => {
      unsubBookings();
      unsubAuth();
    };
  }, []);

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'ACTIVE') return ACTIVE_STATUSES.has(b.status);
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED';
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED' || b.status === 'DISPUTED';
    return true;
  });

  const bookingColumns: Column<BookingRecord>[] = [
    {
      header: 'Booking ID',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">{row.id}</span>
      ),
    },
    {
      header: 'Service & Category',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[11px] text-slate-600">
            {row.categoryLabel} • {row.cooperativeName}
          </p>
        </div>
      ),
    },
    {
      header: 'Assigned Artisan',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
            {row.workerName ? getInitials(row.workerName) : 'NA'}
          </div>
          <span className="font-medium text-slate-800">
            {row.workerName || 'Awaiting Match'}
          </span>
        </div>
      ),
    },
    {
      header: 'Schedule & Location',
      accessor: (row) => (
        <div>
          <p className="text-slate-800 font-medium">
            {row.scheduledDate}, {row.scheduledTime}
          </p>
          <p className="text-[10px] text-slate-600 truncate max-w-xs">{row.address}</p>
        </div>
      ),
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
    {
      header: 'Actions',
      accessor: (row) => (
        <div className="flex items-center gap-2.5 flex-wrap">
          {row.status === 'PENDING' && (
            <Link
              href={`/request/${row.id}/matching`}
              className="px-2.5 py-1 rounded bg-[#0E2150] text-white text-[11px] font-bold hover:bg-[#1A3470]"
            >
              Matching
            </Link>
          )}
          {(row.status === 'MATCHED' ||
            row.status === 'ACCEPTED' ||
            row.status === 'IN_PROGRESS') && (
            <Link
              href={`/job-tracking/${row.id}`}
              className="px-2.5 py-1 rounded bg-[#059669] text-white text-[11px] font-bold hover:bg-[#047857]"
            >
              Track GPS
            </Link>
          )}
          {row.status === 'COMPLETED' && (
            <Link
              href={`/payment/${row.id}`}
              className="text-[11px] font-semibold text-[#0E2150] hover:underline"
            >
              {row.isPaid ? 'Receipt' : 'Pay Now'}
            </Link>
          )}
          {row.status === 'COMPLETED' && !row.rating && (
            <Link
              href={`/feedback/${row.id}`}
              className="text-[11px] font-semibold text-[#047857] hover:underline"
            >
              Rate
            </Link>
          )}
          {row.status === 'COMPLETED' && typeof row.rating === 'number' && (
            <span className="text-[11px] font-bold text-amber-700">
              ★ {row.rating}/5
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      role="CUSTOMER"
      userName={session.name}
      userSubtitle={session.subtitle}
      title="My Service Bookings"
      subtitle="View ongoing dispatches, completed jobs, and artisan track records."
      actions={
        <Link
          href="/booking"
          className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New Service Request</span>
        </Link>
      }
    >
      {!hydrated ? (
        <div className="h-72 rounded-xl bg-slate-200 animate-pulse" />
      ) : (
        <DataTable
          columns={bookingColumns}
          data={filteredBookings}
          searchValue={(row) =>
            `${row.id} ${row.serviceName} ${row.categoryLabel} ${row.workerName || ''} ${row.status}`
          }
          filterTabs={[
            { label: 'All Bookings', value: 'ALL', count: bookings.length },
            {
              label: 'Active Dispatches',
              value: 'ACTIVE',
              count: bookings.filter((b) => ACTIVE_STATUSES.has(b.status)).length,
            },
            {
              label: 'Completed',
              value: 'COMPLETED',
              count: bookings.filter((b) => b.status === 'COMPLETED').length,
            },
            {
              label: 'Cancelled / Disputed',
              value: 'CANCELLED',
              count: bookings.filter(
                (b) => b.status === 'CANCELLED' || b.status === 'DISPUTED'
              ).length,
            },
          ]}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          searchPlaceholder="Search by ID, trade, artisan..."
        />
      )}
    </DashboardLayout>
  );
}
