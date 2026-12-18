'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircleIcon,
  ShieldCheckIcon,
  ArrowLeftIcon,
  LoaderIcon,
  CreditCardIcon,
  StarIcon,
  AlertCircleIcon,
} from '@/components/icons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import {
  getBookingById,
  markBookingPaid,
  subscribeBookings,
} from '@/data/bookings-store';
import type { BookingRecord, PaymentMethod } from '@/types/platform';
import { apiPost, ApiClientError, isValidUuid } from '@/lib/api';
import { formatINR } from '@/lib/format';

interface CreateOrderResponse {
  id: string;
  gatewayOrderId?: string;
}

export default function CustomerPaymentPage({
  params,
}: {
  params: { jobId: string };
}) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const found = getBookingById(params.jobId);
      setBooking(found);
      if (found) {
        setPaymentMethod(found.paymentMethod);
      }
      setHydrated(true);
    };

    sync();
    return subscribeBookings(sync);
  }, [params.jobId]);

  if (!hydrated) {
    return (
      <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="w-full max-w-lg h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          <EmptyState
            title="Invoice Not Found"
            description={`No cooperative job invoice was found for ID "${params.jobId}".`}
            actionText="Go to Payment Portal"
            actionHref="/payment"
          />
        </div>
      </div>
    );
  }

  const amount = booking.amount;
  const platformFee = 0; // Cooperative guarantee: 0% customer platform fee
  const totalAmount = amount + platformFee;
  const isPayable = booking.status === 'COMPLETED';
  const isPaid = booking.isPaid || booking.paymentStatus === 'COMPLETED';

  const handlePayNow = async () => {
    setError(null);

    if (!isPayable) {
      setError('Payment is locked until the artisan marks this service job completed.');
      return;
    }

    if (isPaid) {
      return;
    }

    setLoading(true);
    let gatewayPaymentId: string | undefined;

    if (isValidUuid(booking.id)) {
      try {
        const order = await apiPost<CreateOrderResponse>(
          `/payments/${booking.id}/create-order`,
          { paymentMethod }
        );
        gatewayPaymentId = order.gatewayOrderId || order.id;
      } catch (err: unknown) {
        if (err instanceof ApiClientError && err.statusCode !== 0) {
          setError(`${err.errorCode}: ${err.message}`);
          setLoading(false);
          return;
        }
        // Offline / preview fallback continues to local idempotent store
      }
    }

    const result = markBookingPaid(booking.id, {
      paymentMethod,
      paymentId: gatewayPaymentId,
    });

    if (result.errorCode === 'JOB_NOT_PAYABLE') {
      setError('Job must be completed before payment can be settled.');
    } else if (result.booking) {
      setBooking(result.booking);
    }

    setLoading(false);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
      <div className="card-base w-full max-w-lg p-8 sm:p-10 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <Link
            href={`/job-tracking/${booking.id}`}
            className="text-xs font-heading font-bold text-[#475569] hover:text-[#0D1829] flex items-center gap-1.5 transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" /> Back to Live Tracking
          </Link>
          <StatusBadge status={isPaid ? 'COMPLETED' : booking.status} />
        </div>

        {isPaid ? (
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-[#D1FAE5] border border-[#059669]/30 rounded-full flex items-center justify-center mx-auto mb-5 text-[#047857] shadow-sm">
              <CheckCircleIcon className="w-9 h-9" />
            </div>

            <span className="eyebrow block mb-1">Settlement Confirmed</span>
            <h1 className="font-heading font-black text-2xl sm:text-3xl text-[#0D1829] mb-2 tracking-tight">
              Payment Completed!
            </h1>
            <p className="font-sans text-sm text-[#475569] mb-6 max-w-sm mx-auto">
              Receipt{' '}
              <code className="font-bold text-[#0E2150]">
                #INV-{booking.id.toUpperCase()}
              </code>{' '}
              settled via {booking.paymentMethod}. {formatINR(totalAmount)} deposited directly into{' '}
              {booking.workerName || 'the artisan'}&apos;s cooperative account with ₹0 platform fee.
            </p>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-600">Service:</span>
                <span className="font-bold text-slate-900 text-right">{booking.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Society:</span>
                <span className="font-medium text-slate-800 text-right">
                  {booking.cooperativeName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Paid (0% Fee):</span>
                <span className="font-bold text-[#047857]">
                  {formatINR(totalAmount, { decimals: 2 })}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {!booking.rating ? (
                <button
                  type="button"
                  onClick={() => router.push(`/feedback/${booking.id}`)}
                  className="btn-action px-6 py-3 text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <StarIcon className="w-4 h-4" /> Rate Worker &amp; Leave Review
                </button>
              ) : (
                <Link
                  href="/customer/payments"
                  className="btn-primary px-6 py-3 text-xs uppercase tracking-wider text-center"
                >
                  View All Receipts
                </Link>
              )}
              <button
                type="button"
                onClick={() => router.push('/booking')}
                className="btn-outline px-6 py-3 text-xs uppercase tracking-wider"
              >
                Book Another Service
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-6">
              <div>
                <span className="eyebrow block">Cooperative Ledger</span>
                <h1 className="font-heading font-black text-2xl text-[#0D1829] tracking-tight">
                  Service Invoice
                </h1>
                <p className="text-xs text-slate-600 font-mono mt-0.5">
                  {booking.id} • {booking.serviceName}
                </p>
              </div>
              <span className="badge-pill bg-[#D1FAE5] text-[#047857]">
                Razorpay Secured
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-[10px] text-xs font-medium flex items-center gap-2"
              >
                <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!isPayable && (
              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-2">
                <p className="font-bold">Payment Unlocks After Work Completion</p>
                <p>
                  Current status is <strong>{booking.status.replace(/_/g, ' ')}</strong>. Per cooperative Rule TS6, invoices can only be paid once the job is marked completed.
                </p>
                <Link
                  href={`/job-tracking/${booking.id}`}
                  className="inline-block font-bold text-[#0E2150] underline"
                >
                  Track Job &amp; Mark Complete →
                </Link>
              </div>
            )}

            {/* Line Items */}
            <div className="space-y-3.5 mb-6 text-sm">
              <div className="flex justify-between text-[#0D1829] font-medium">
                <span>Fair-Wage Labour Payout (100% Direct)</span>
                <span className="font-heading font-bold">
                  {formatINR(amount, { decimals: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-[#475569] text-xs">
                <span>Society Welfare Reserve (1% from Guild Reserve)</span>
                <span className="font-semibold text-slate-700">
                  {formatINR(booking.welfareReserveAmount, { decimals: 2 })} (Included)
                </span>
              </div>
              <div className="flex justify-between text-[#475569] text-xs">
                <span>Customer Platform / Middleman Fee</span>
                <span className="font-bold text-[#047857]">₹0.00 (0%)</span>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-between text-base font-heading font-black text-[#0D1829]">
                <span>Total Amount Due</span>
                <span className="text-[#047857] text-xl">
                  {formatINR(totalAmount, { decimals: 2 })}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="mb-6">
              <span className="label-style block mb-2">Payment Method</span>
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'CARD', 'CASH'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={paymentMethod === method}
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                      paymentMethod === method
                        ? 'bg-[#0E2150] text-white border-[#0E2150]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] mb-6 text-xs text-[#475569] flex items-start gap-2.5">
              <ShieldCheckIcon className="w-4 h-4 text-[#059669] mt-0.5 shrink-0" />
              <span>
                100% of the artisan labour charge transfers directly to{' '}
                <strong>{booking.workerName || 'the assigned artisan'}</strong>. Idempotent payment keyed on{' '}
                <code className="font-mono">jobId</code> per Rule A5.
              </span>
            </div>

            <button
              type="button"
              onClick={handlePayNow}
              disabled={loading || !isPayable}
              className="btn-action w-full py-3.5 px-6 text-sm uppercase tracking-wider font-heading font-black flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <LoaderIcon className="w-4 h-4 animate-spin" /> Processing Settlement...
                </>
              ) : (
                <>
                  <CreditCardIcon className="w-4 h-4" /> Pay {formatINR(totalAmount)} via{' '}
                  {paymentMethod}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
