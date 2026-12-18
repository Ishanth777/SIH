'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CreditCardIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  AlertCircleIcon,
} from '@/components/icons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { getBookings, getBookingById, subscribeBookings } from '@/data/bookings-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import type { BookingRecord } from '@/types/platform';
import { isValidUuid } from '@/lib/api';
import { formatINR } from '@/lib/format';

export default function GeneralPaymentPortalPage() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [customJobId, setCustomJobId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const customerId = session.customerId || 'c-101';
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

  const payableJobs = bookings.filter((b) => b.status === 'COMPLETED' && !b.isPaid);
  const inProgressUnpaid = bookings.filter(
    (b) => b.status !== 'COMPLETED' && b.status !== 'CANCELLED' && !b.isPaid
  );
  const settledJobs = bookings.filter((b) => b.isPaid);

  const handleDirectLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const trimmed = customJobId.trim();
    if (!trimmed) {
      setLookupError('Please enter a Job ID (e.g., JOB-9836).');
      return;
    }

    const found = getBookingById(trimmed);
    if (!found && !isValidUuid(trimmed)) {
      setLookupError(
        `No booking found matching "${trimmed}". Enter an existing Booking ID from your ledger below.`
      );
      return;
    }

    router.push(`/payment/${found ? found.id : trimmed}`);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono mb-2">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-700" />
              <span>UPI-First Razorpay Cooperative Gateway</span>
            </div>
            <h1 className="font-heading font-black text-2xl sm:text-3xl text-[#0E2150] tracking-tight">
              Cooperative Payment &amp; Settlement Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              ₹0 customer platform fee. 100% of the customer&apos;s trade wage is disbursed directly to the guild artisan.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/customer/payments"
              className="text-xs font-bold px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#0E2150] transition"
            >
              Invoices &amp; History →
            </Link>
          </div>
        </div>

        {/* Direct Job Checkout Box */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-heading font-bold text-sm text-[#0E2150] flex items-center gap-2">
              <CreditCardIcon className="w-4 h-4 text-[#059669]" />
              <span>Direct Job Checkout / Invoice Lookup</span>
            </h2>
            <span className="text-[10px] font-mono text-slate-600 font-bold">
              Rule A5 Idempotent • Rule TS6 Completed-Only
            </span>
          </div>

          <form onSubmit={handleDirectLookup} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={customJobId}
              onChange={(e) => {
                setCustomJobId(e.target.value);
                if (lookupError) setLookupError(null);
              }}
              placeholder="Enter Booking ID (e.g. JOB-9836)"
              aria-label="Enter Booking ID for checkout"
              className="flex-1 px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150] font-mono font-bold text-slate-900"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0E2150] hover:bg-[#1A3470] text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
            >
              <span>Open Invoice</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </form>

          {lookupError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2"
            >
              <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}
        </div>

        {!hydrated ? (
          <div className="space-y-4">
            <div className="h-32 rounded-2xl bg-slate-200 animate-pulse" />
            <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Completed Jobs Ready for Payment */}
            <div className="space-y-3">
              <h2 className="font-heading font-bold text-sm text-[#0E2150] flex items-center justify-between">
                <span>Completed Services Ready for Settlement</span>
                <span className="text-xs font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-bold">
                  {payableJobs.length} Payable
                </span>
              </h2>

              {payableJobs.length === 0 ? (
                <EmptyState
                  title="No Pending Completed Invoices"
                  description="All completed bookings in your account have been settled."
                  actionText="View My Bookings"
                  actionHref="/customer/bookings"
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {payableJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-slate-600">
                            {job.id}
                          </span>
                          <StatusBadge status={job.paymentStatus} />
                        </div>
                        <h3 className="font-heading font-bold text-sm text-slate-900">
                          {job.serviceName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Artisan: <strong className="text-slate-900">{job.workerName}</strong>
                        </p>
                        <p className="text-[11px] text-slate-500">{job.cooperativeName}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-600 font-bold uppercase block">
                            Total Due (₹0 Fee)
                          </span>
                          <span className="font-heading font-black text-base text-slate-900">
                            {formatINR(job.amount)}
                          </span>
                        </div>

                        <Link
                          href={`/payment/${job.id}`}
                          className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5"
                        >
                          <span>Pay via UPI / Card</span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Jobs Awaiting Completion */}
            {inProgressUnpaid.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-heading font-bold text-sm text-[#0E2150] flex items-center justify-between">
                  <span>Active Dispatches (Unlocks After Completion)</span>
                  <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 font-bold">
                    {inProgressUnpaid.length} Active
                  </span>
                </h2>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm divide-y divide-slate-100">
                  {inProgressUnpaid.map((job) => (
                    <div
                      key={job.id}
                      className="py-3 flex items-center justify-between gap-4 text-xs first:pt-0 last:pb-0 flex-wrap"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0E2150]">{job.id}</span>
                          <span className="text-slate-800 font-semibold">{job.serviceName}</span>
                        </div>
                        <span className="text-[11px] text-slate-600">
                          {job.workerName ? `Artisan: ${job.workerName}` : 'Awaiting artisan match'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={job.status} />
                        <Link
                          href={
                            job.status === 'PENDING'
                              ? `/request/${job.id}/matching`
                              : `/job-tracking/${job.id}`
                          }
                          className="text-xs font-bold text-[#0E2150] hover:underline"
                        >
                          {job.status === 'PENDING' ? 'Matching Room →' : 'Track Job →'}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recently Settled Payments */}
            <div className="space-y-3">
              <h2 className="font-heading font-bold text-sm text-[#0E2150] flex items-center justify-between">
                <span>Settled Cooperative Receipts</span>
                <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                  {settledJobs.length} Settled
                </span>
              </h2>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm divide-y divide-slate-100">
                {settledJobs.length === 0 ? (
                  <p className="text-xs text-slate-600 py-2">No settled receipts yet.</p>
                ) : (
                  settledJobs.map((job) => (
                    <div
                      key={job.id}
                      className="py-3 flex items-center justify-between gap-4 text-xs first:pt-0 last:pb-0 flex-wrap"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0E2150]">
                            INV-{job.id}
                          </span>
                          <span className="text-slate-800 font-semibold">{job.serviceName}</span>
                        </div>
                        <span className="text-[11px] text-slate-600">
                          Artisan: {job.workerName || 'Assigned Artisan'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-heading font-bold text-slate-900">
                          {formatINR(job.amount)}
                        </span>
                        <StatusBadge status="COMPLETED" />
                        <Link
                          href={`/payment/${job.id}`}
                          className="text-xs font-bold text-[#0E2150] hover:underline"
                        >
                          View Receipt →
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
