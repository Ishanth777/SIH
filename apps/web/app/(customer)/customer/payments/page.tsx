'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable, Column } from '@/components/common/DataTable';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { DEFAULT_DEMO_SESSIONS, getSession, subscribeAuth } from '@/data/auth-store';
import type { AuthSession, BookingRecord } from '@/types/platform';
import { formatINR } from '@/lib/format';
import { RupeeIcon, ShieldCheckIcon, CreditCardIcon } from '@/components/icons';

export default function CustomerPaymentsPage() {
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

  const paymentColumns: Column<BookingRecord>[] = [
    {
      header: 'Invoice #',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">INV-{row.id}</span>
      ),
    },
    {
      header: 'Service Item',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[11px] text-slate-600">{row.cooperativeName}</p>
        </div>
      ),
    },
    {
      header: 'Worker Payout (100%)',
      accessor: (row) => (
        <span className="font-medium text-slate-800">
          {row.workerName || 'Awaiting Assignment'}
        </span>
      ),
    },
    {
      header: 'Method',
      accessor: (row) => (
        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
          {row.paymentMethod}
        </span>
      ),
    },
    {
      header: 'Total Amount',
      accessor: (row) => (
        <span className="font-bold text-slate-900">{formatINR(row.amount)}</span>
      ),
    },
    {
      header: 'Payment Status',
      accessor: (row) => (
        <StatusBadge status={row.isPaid ? 'COMPLETED' : row.paymentStatus} />
      ),
    },
    {
      header: 'Action',
      accessor: (row) =>
        row.isPaid ? (
          <Link
            href={`/payment/${row.id}`}
            className="text-xs font-bold text-[#0E2150] hover:underline"
          >
            View Receipt
          </Link>
        ) : row.status === 'COMPLETED' ? (
          <Link
            href={`/payment/${row.id}`}
            className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold"
          >
            Pay Now
          </Link>
        ) : (
          <Link
            href={
              row.status === 'PENDING'
                ? `/request/${row.id}/matching`
                : `/job-tracking/${row.id}`
            }
            className="text-xs font-semibold text-slate-600 hover:underline"
          >
            {row.status === 'CANCELLED' ? 'Cancelled' : 'Track Job'}
          </Link>
        ),
    },
  ];

  const settledBookings = bookings.filter((b) => b.isPaid);
  const totalSpent = settledBookings.reduce((acc, b) => acc + b.amount, 0);
  const totalWelfareReserve = settledBookings.reduce(
    (acc, b) => acc + (b.welfareReserveAmount ?? b.amount * 0.01),
    0
  );

  return (
    <DashboardLayout
      role="CUSTOMER"
      userName={session.name}
      userSubtitle={session.subtitle}
      title="Invoices & Cooperative Receipts"
      subtitle="Transparent accounting with ₹0 customer platform fee and 100% direct labour wage disbursement."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Total Settled Payments"
          value={hydrated ? formatINR(totalSpent) : '—'}
          subtext="100% paid directly to artisans"
          icon={<RupeeIcon className="w-5 h-5 text-[#0E2150]" />}
        />
        <StatCard
          label="Platform / Middleman Cut"
          value="₹0.00"
          subtext="Cooperative non-extractive model"
          icon={<CreditCardIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Society Welfare Reserve (1%)"
          value={hydrated ? formatINR(totalWelfareReserve, { decimals: 2 }) : '—'}
          subtext="PMSBY + Society health fund"
          icon={<ShieldCheckIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      {!hydrated ? (
        <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
      ) : (
        <DataTable
          title="Payment Ledger"
          columns={paymentColumns}
          data={bookings}
          searchValue={(row) =>
            `INV-${row.id} ${row.serviceName} ${row.workerName || ''} ${row.paymentStatus} ${row.paymentMethod}`
          }
          searchPlaceholder="Search invoice # or service..."
        />
      )}
    </DashboardLayout>
  );
}
