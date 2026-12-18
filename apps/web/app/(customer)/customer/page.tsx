'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { StatCard } from '@/components/common/StatCard';
import { DataTable, Column } from '@/components/common/DataTable';
import {
  BriefcaseIcon,
  MapPinIcon,
  ClockIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  RupeeIcon,
  PlusIcon,
  ZapIcon,
  WrenchIcon,
  SparklesIcon,
  HeartPulseIcon,
} from '@/components/icons';
import { SERVICE_CATEGORIES } from '@/data/mock-data';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { DEFAULT_DEMO_SESSIONS, getSession, subscribeAuth } from '@/data/auth-store';
import type { AuthSession, BookingRecord, ServiceCategoryCode } from '@/types/platform';
import { formatINR, getInitials } from '@/lib/format';

const ACTIVE_STATUSES = new Set([
  'PENDING',
  'MATCHED',
  'ACCEPTED',
  'IN_PROGRESS',
]);

function renderCategoryIcon(code: ServiceCategoryCode) {
  switch (code) {
    case 'ELECTRICIAN':
      return <ZapIcon className="w-4 h-4" />;
    case 'PLUMBER':
      return <WrenchIcon className="w-4 h-4" />;
    case 'CLEANER':
      return <SparklesIcon className="w-4 h-4" />;
    case 'CAREGIVER':
      return <HeartPulseIcon className="w-4 h-4" />;
    default:
      return <BriefcaseIcon className="w-4 h-4" />;
  }
}

export default function CustomerDashboardPage() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession>(DEFAULT_DEMO_SESSIONS.CUSTOMER);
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

  const activeBookings = bookings.filter((b) => ACTIVE_STATUSES.has(b.status));
  const primaryActive =
    activeBookings.find((b) => b.status === 'IN_PROGRESS') || activeBookings[0];
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
  const totalSettledAmount = completedBookings
    .filter((b) => b.isPaid)
    .reduce((acc, b) => acc + b.amount, 0);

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
      header: 'Artisan',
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
      header: 'Date & Time',
      accessor: (row) => (
        <span className="text-slate-600">
          {row.scheduledDate}, {row.scheduledTime}
        </span>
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
              className="text-[11px] font-bold text-[#0E2150] hover:underline"
            >
              Matching
            </Link>
          )}
          {(row.status === 'MATCHED' ||
            row.status === 'ACCEPTED' ||
            row.status === 'IN_PROGRESS') && (
            <Link
              href={`/job-tracking/${row.id}`}
              className="px-2 py-0.5 rounded bg-[#059669] text-white text-[11px] font-bold hover:bg-[#047857]"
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
      title="Household Service Hub"
      subtitle="Manage your home service requests, live artisan tracking, and cooperative receipts."
      actions={
        <Link
          href="/booking"
          className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Book New Service</span>
        </Link>
      }
    >
      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Active Dispatches"
          value={
            hydrated
              ? activeBookings.length > 0
                ? `${activeBookings.length} Active`
                : '0 Active'
              : '—'
          }
          subtext="PostGIS real-time tracking"
          icon={<ClockIcon className="w-5 h-5 text-amber-600" />}
        />
        <StatCard
          label="Completed Services"
          value={hydrated ? completedBookings.length : '—'}
          subtext="100% verified guild completions"
          icon={<CheckCircleIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Direct Artisan Payouts"
          value={hydrated ? formatINR(totalSettledAmount) : '—'}
          subtext="₹0 middleman platform fee"
          icon={<RupeeIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      {/* Active Ongoing Service Card */}
      {hydrated && primaryActive && (
        <div className="bg-gradient-to-r from-emerald-950 via-[#0E2150] to-[#081435] rounded-xl p-6 text-white shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-500/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">
                  Active Dispatch • {primaryActive.id}
                  {activeBookings.length > 1
                    ? ` (+${activeBookings.length - 1} more active)`
                    : ''}
                </span>
                <h2 className="font-heading font-bold text-lg text-white mt-0.5">
                  {primaryActive.serviceName}
                </h2>
              </div>
            </div>
            <StatusBadge status={primaryActive.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <BriefcaseIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Assigned Artisan:{' '}
                <strong className="text-white">
                  {primaryActive.workerName || 'Awaiting Cooperative Match'}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPinIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{primaryActive.address}</span>
            </div>
            <div className="flex items-center gap-2">
              <RupeeIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Standard Cost:{' '}
                <strong className="text-white">{formatINR(primaryActive.amount)}</strong>
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-emerald-300">
              Cooperative Society: {primaryActive.cooperativeName}
            </span>
            <div className="flex items-center gap-3">
              {primaryActive.status === 'PENDING' ? (
                <Link
                  href={`/request/${primaryActive.id}/matching`}
                  className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
                >
                  <span>Open Matching Room</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  href={`/job-tracking/${primaryActive.id}`}
                  className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
                >
                  <span>Live GPS Tracking</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Re-Book Trade Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-base text-[#0E2150]">
            Quick Trade Dispatch
          </h3>
          <Link href="/services" className="text-xs font-semibold text-[#047857] hover:underline">
            View All Categories
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {SERVICE_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/booking?category=${cat.code}`}
              className="p-4 rounded-xl bg-white border border-slate-200 hover:border-[#0E2150] transition group space-y-2 shadow-sm"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0E2150] group-hover:text-white flex items-center justify-center text-[#0E2150] transition">
                {renderCategoryIcon(cat.code)}
              </div>
              <div>
                <p className="font-heading font-bold text-xs text-slate-900 group-hover:text-[#0E2150]">
                  {cat.name}
                </p>
                <p className="text-[10px] text-slate-600">
                  {formatINR(cat.baseRateMin)} – {formatINR(cat.baseRateMax)}/hr
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Booking History DataTable */}
      {!hydrated ? (
        <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
      ) : (
        <DataTable
          title="Service Booking History"
          subtitle="Transparent ledger of all your household cooperative services."
          columns={bookingColumns}
          data={bookings}
          searchValue={(row) =>
            `${row.id} ${row.serviceName} ${row.categoryLabel} ${row.workerName || ''} ${row.status}`
          }
          searchPlaceholder="Search by booking ID, trade, or artisan..."
        />
      )}
    </DashboardLayout>
  );
}
