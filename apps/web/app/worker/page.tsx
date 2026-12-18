'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import {
  BriefcaseIcon,
  RupeeIcon,
  StarIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  UserCheckIcon,
} from '@/components/icons';
import {
  BOOKINGS_DATA,
  INITIAL_WELFARE_ENROLLMENTS,
  WELFARE_SCHEMES,
  WORKERS_DATA,
} from '@/data/mock-data';
import {
  acceptJobOffer,
  getBookings,
  rejectJobOffer,
  subscribeBookings,
  updateBookingStatus,
} from '@/data/bookings-store';
import {
  getWorkerById,
  getWorkerWelfareEnrollments,
  subscribePlatform,
  toggleWorkerAvailability,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatINR } from '@/lib/format';
import type {
  BookingRecord,
  WelfareEnrollmentRecord,
  WorkerProfile,
} from '@/types/platform';

export default function WorkerDashboardPage() {
  const [worker, setWorker] = useState<WorkerProfile>(WORKERS_DATA[0]);
  const [bookings, setBookings] = useState<BookingRecord[]>(BOOKINGS_DATA);
  const [enrollments, setEnrollments] = useState<WelfareEnrollmentRecord[]>(
    INITIAL_WELFARE_ENROLLMENTS.filter((e) => e.workerId === WORKERS_DATA[0].id)
  );
  const [arrivedJobIds, setArrivedJobIds] = useState<string[]>([]);
  const [declinedOfferIds, setDeclinedOfferIds] = useState<string[]>([]);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    const syncState = () => {
      const session = getSession();
      const targetWorkerId =
        session.role === 'WORKER' && session.workerId
          ? session.workerId
          : WORKERS_DATA[0].id;
      const resolvedWorker = getWorkerById(targetWorkerId) || WORKERS_DATA[0];
      setWorker(resolvedWorker);
      setBookings(getBookings());
      setEnrollments(getWorkerWelfareEnrollments(resolvedWorker.id));
    };

    syncState();
    const unsubAuth = subscribeAuth(syncState);
    const unsubBookings = subscribeBookings(syncState);
    const unsubPlatform = subscribePlatform(syncState);

    return () => {
      unsubAuth();
      unsubBookings();
      unsubPlatform();
    };
  }, []);

  const showToast = (message: string) => {
    setFeedbackMessage(message);
  };

  const handleToggleAvailability = () => {
    const updated = toggleWorkerAvailability(worker.id);
    if (updated) {
      setWorker(updated);
      showToast(
        updated.isAvailable
          ? 'Availability updated: You are now On Duty for PostGIS dispatch.'
          : 'Availability updated: You are now Offline and paused from new offers.'
      );
    }
  };

  const handleAcceptOffer = (offer: BookingRecord) => {
    const updated = acceptJobOffer(offer.id, worker.id, worker.fullName);
    if (updated) {
      showToast(`Accepted job ${updated.id}. Proceed to customer location when ready.`);
    }
  };

  const handleDeclineOffer = (offer: BookingRecord) => {
    rejectJobOffer(offer.id);
    setDeclinedOfferIds((prev) => (prev.includes(offer.id) ? prev : [...prev, offer.id]));
    showToast(`Declined offer ${offer.id}. Returned to guild dispatch queue.`);
  };

  const activeJob = bookings.find(
    (b) =>
      b.workerId === worker.id &&
      (b.status === 'MATCHED' || b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS')
  );

  const pendingOffers = bookings.filter(
    (b) =>
      b.cooperativeId === worker.cooperativeId &&
      b.status === 'PENDING' &&
      !declinedOfferIds.includes(b.id)
  );

  const completedJobsInStore = bookings.filter(
    (b) => b.workerId === worker.id && b.status === 'COMPLETED'
  ).length;

  const isArrived = activeJob ? arrivedJobIds.includes(activeJob.id) : false;

  const workflowStageLabel = activeJob
    ? activeJob.status === 'IN_PROGRESS'
      ? 'IN_PROGRESS'
      : isArrived
      ? 'ARRIVED'
      : activeJob.status
    : 'IDLE';

  const handleMarkArrived = (jobId: string) => {
    setArrivedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]));
    showToast(`Marked arrival on site for ${jobId}.`);
  };

  const handleStartDiagnostics = (jobId: string) => {
    const updated = updateBookingStatus(jobId, 'IN_PROGRESS');
    if (updated) {
      showToast(`Job ${jobId} is now IN PROGRESS.`);
    }
  };

  const handleCompleteJob = (jobId: string) => {
    const updated = updateBookingStatus(jobId, 'COMPLETED');
    if (updated) {
      showToast(
        `Job ${jobId} marked COMPLETED. Customer checkout is now unlocked for direct UPI settlement.`
      );
    }
  };

  const activeEnrollments = enrollments.filter((e) => e.status === 'ACTIVE');
  const hasPmsby = activeEnrollments.some((e) => e.schemeId === 'sch-01');

  return (
    <DashboardLayout
      role="WORKER"
      userName={worker.fullName}
      userSubtitle={`${worker.category} • ${worker.cooperativeName}`}
      title="Guild Artisan Desk"
      subtitle="Manage your daily availability, active on-site service dispatches, and cooperative welfare."
      actions={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleAvailability}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              worker.isAvailable
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                worker.isAvailable ? 'bg-white animate-pulse' : 'bg-slate-600'
              }`}
            />
            <span>
              {worker.isAvailable
                ? 'On Duty (Available for Dispatch)'
                : 'Offline (Not Receiving Jobs)'}
            </span>
          </button>
        </div>
      }
    >
      {feedbackMessage && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircleIcon className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-emerald-800 font-bold hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Worker Key KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="This Month Earnings"
          value={formatINR(worker.monthlyEarnings)}
          subtext="0% platform cut • direct UPI payout"
          icon={<RupeeIcon className="w-5 h-5 text-[#059669]" />}
        />
        <StatCard
          label="Completed Jobs"
          value={worker.completedJobs}
          subtext={`${completedJobsInStore} recent ledger completions`}
          icon={<CheckCircleIcon className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          label="Customer Rating"
          value={worker.rating > 0 ? `${worker.rating} / 5.0` : 'New'}
          subtext={`Based on ${worker.reviewCount} verified reviews`}
          icon={<StarIcon className="w-5 h-5 text-amber-500" />}
        />
        <StatCard
          label="Welfare Status"
          value={`${activeEnrollments.length} / ${WELFARE_SCHEMES.length} Enrolled`}
          subtext={hasPmsby ? 'PMSBY ₹2,00,000 cover active' : 'Enrollment available'}
          icon={<ShieldCheckIcon className="w-5 h-5 text-[#0E2150]" />}
        />
      </div>

      {/* 2. Active Assigned Job Workflow Card */}
      {activeJob ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-[#0E2150]">{activeJob.id}</span>
                <StatusBadge
                  status={activeJob.urgency === 'EMERGENCY' ? 'HIGH' : 'LOW'}
                />
              </div>
              <h3 className="font-heading font-bold text-lg text-[#0E2150] mt-1">
                {activeJob.serviceName}
              </h3>
            </div>
            <StatusBadge status={activeJob.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="space-y-1">
              <span className="text-slate-500 uppercase font-bold text-[10px]">Customer Details</span>
              <p className="font-bold text-slate-900 text-sm">{activeJob.customerName}</p>
              <p className="text-slate-600">{activeJob.customerPhone}</p>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 uppercase font-bold text-[10px]">Service Location</span>
              <p className="text-slate-800 leading-relaxed font-medium">{activeJob.address}</p>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(activeJob.address)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-[11px] font-semibold text-[#047857] hover:underline"
              >
                Open in Google Maps GPS →
              </a>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 uppercase font-bold text-[10px]">Fair Wage Settlement</span>
              <p className="font-bold text-slate-900 text-base">{formatINR(activeJob.amount)}</p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                100% direct UPI disbursement • 0% fee
              </p>
            </div>
          </div>

          {/* On-Site Progression Controls */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600 font-medium">Workflow Stage:</span>
              <span className="text-xs font-bold text-[#0E2150] uppercase">
                {workflowStageLabel.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeJob.status === 'MATCHED' && (
                <button
                  type="button"
                  onClick={() => handleAcceptOffer(activeJob)}
                  className="px-4 py-2 rounded-lg bg-[#0E2150] text-white text-xs font-bold hover:bg-[#1A3470]"
                >
                  Accept Dispatch
                </button>
              )}

              {activeJob.status === 'ACCEPTED' && !isArrived && (
                <button
                  type="button"
                  onClick={() => handleMarkArrived(activeJob.id)}
                  className="px-4 py-2 rounded-lg bg-[#0E2150] text-white text-xs font-bold hover:bg-[#1A3470]"
                >
                  Mark Arrived on Site
                </button>
              )}

              {activeJob.status === 'ACCEPTED' && isArrived && (
                <button
                  type="button"
                  onClick={() => handleStartDiagnostics(activeJob.id)}
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
                >
                  Start Service Diagnostics
                </button>
              )}

              {activeJob.status === 'IN_PROGRESS' && (
                <button
                  type="button"
                  onClick={() => handleCompleteJob(activeJob.id)}
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
                >
                  Sign Off &amp; Complete Service
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No Active On-Site Dispatch"
          description="You have no active job in progress right now. Review open guild offers below or inspect your full dispatch history."
          actionText="Open Jobs Radar"
          actionHref="/worker/jobs"
        />
      )}

      {/* 3. Pending Dispatch Offers in Cooperative */}
      {pendingOffers.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-[#0E2150]">
                Open Cooperative Dispatch Offers ({pendingOffers.length})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Requests within {worker.cooperativeName} awaiting artisan acceptance.
              </p>
            </div>
            <Link
              href="/worker/jobs"
              className="text-xs font-bold text-[#047857] hover:underline"
            >
              View All Jobs →
            </Link>
          </div>

          <div className="space-y-3">
            {pendingOffers.map((offer) => (
              <div
                key={offer.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#0E2150]">{offer.id}</span>
                    <StatusBadge status={offer.status} />
                    <span className="text-[11px] font-semibold text-slate-600">
                      {offer.categoryLabel} • {offer.urgency}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-slate-900">{offer.serviceName}</p>
                  <p className="text-xs text-slate-600">{offer.address}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <span className="font-heading font-black text-base text-[#0E2150]">
                    {formatINR(offer.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeclineOffer(offer)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAcceptOffer(offer)}
                    className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
                  >
                    Accept Offer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Quick Links Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Link
          href="/worker/jobs"
          className="p-5 rounded-xl bg-white border border-slate-200 hover:border-[#0E2150] transition space-y-2 group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0E2150] group-hover:text-white flex items-center justify-center text-[#0E2150] transition">
            <BriefcaseIcon className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-bold text-sm text-[#0E2150]">Available Jobs Radar</h4>
          <p className="text-xs text-slate-600">
            Accept nearby dispatch offers and review past service history.
          </p>
        </Link>

        <Link
          href="/worker/earnings"
          className="p-5 rounded-xl bg-white border border-slate-200 hover:border-[#0E2150] transition space-y-2 group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0E2150] group-hover:text-white flex items-center justify-center text-[#0E2150] transition">
            <RupeeIcon className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-bold text-sm text-[#0E2150]">Earnings &amp; Bank Payouts</h4>
          <p className="text-xs text-slate-600">
            Direct UPI settlements, zero deductions, and transaction statements.
          </p>
        </Link>

        <Link
          href="/worker/welfare"
          className="p-5 rounded-xl bg-white border border-slate-200 hover:border-[#0E2150] transition space-y-2 group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0E2150] group-hover:text-white flex items-center justify-center text-[#0E2150] transition">
            <ShieldCheckIcon className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-bold text-sm text-[#0E2150]">Cooperative Welfare</h4>
          <p className="text-xs text-slate-600">
            PMSBY insurance coverage, family health fund, and NSDC grants.
          </p>
        </Link>

        <Link
          href="/worker/profile"
          className="p-5 rounded-xl bg-white border border-slate-200 hover:border-[#0E2150] transition space-y-2 group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#0E2150] group-hover:text-white flex items-center justify-center text-[#0E2150] transition">
            <UserCheckIcon className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-bold text-sm text-[#0E2150]">KYC &amp; Guild Profile</h4>
          <p className="text-xs text-slate-600">
            Inspect NSQF credentials, MinIO KYC status, and quality metrics.
          </p>
        </Link>
      </div>
    </DashboardLayout>
  );
}
