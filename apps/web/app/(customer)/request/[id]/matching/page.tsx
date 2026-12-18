'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMatchingStatus } from '@/hooks/useMatchingStatus';
import { MatchingStatusIndicator } from '@/components/booking/MatchingStatusIndicator';
import { WorkerRecommendationChatbot } from '@/components/matching/WorkerRecommendationChatbot';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { CandidateWorker } from '@/types/matching.types';
import type { BookingRecord, WorkerProfile } from '@/types/platform';
import {
  acceptJobOffer,
  addBooking,
  getBookingById,
  subscribeBookings,
  updateBookingStatus,
} from '@/data/bookings-store';
import { getWorkers, subscribePlatform } from '@/data/platform-store';
import { getSession } from '@/data/auth-store';
import { SERVICE_CATEGORIES } from '@/data/mock-data';
import { isValidUuid } from '@/lib/api';
import { formatINR, formatCategoryLabel, getInitials } from '@/lib/format';
import {
  ArrowLeftIcon,
  SparklesIcon,
  ShieldCheckIcon,
  StarIcon,
  CheckCircleIcon,
} from '@/components/icons';

function scoreDeterministicWorkers(
  workers: WorkerProfile[],
  preferredSocietyId?: string
): Array<WorkerProfile & { deterministicScore: number; etaMinutes: number }> {
  return workers
    .map((worker, idx) => {
      const sameSocietyBoost = worker.cooperativeId === preferredSocietyId ? 6 : 0;
      const availabilityBoost = worker.isAvailable ? 12 : 2;
      const ratingPoints = (worker.rating / 5) * 25;
      const skillPoints = worker.nsqfLevel.includes('Level 5') ? 20 : 18;
      const rotationPoints = Math.max(10, 15 - worker.completedJobs / 65);
      const baseProximity = Math.max(20, 32 - idx * 3) + sameSocietyBoost + availabilityBoost * 0.5;
      const deterministicScore = Number(
        Math.min(99.5, baseProximity + ratingPoints + skillPoints + rotationPoints - 15).toFixed(1)
      );
      return {
        ...worker,
        deterministicScore,
        etaMinutes: worker.isAvailable ? 12 + idx * 6 : 25 + idx * 6,
      };
    })
    .sort((a, b) => b.deterministicScore - a.deterministicScore);
}

export default function RequestMatchingPage() {
  const params = useParams();
  const paramId = String(params.id || '');

  const [hydrated, setHydrated] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [verifiedWorkers, setVerifiedWorkers] = useState<WorkerProfile[]>([]);

  useEffect(() => {
    const syncBookings = () => {
      setBooking(getBookingById(paramId));
      setHydrated(true);
    };
    const syncWorkers = () => {
      setVerifiedWorkers(getWorkers({ status: 'VERIFIED' }));
    };

    syncBookings();
    syncWorkers();
    const unsubBookings = subscribeBookings(syncBookings);
    const unsubPlatform = subscribePlatform(syncWorkers);
    return () => {
      unsubBookings();
      unsubPlatform();
    };
  }, [paramId]);

  const pollId = useMemo(() => {
    if (!hydrated) return null;
    if (booking?.requestId && isValidUuid(booking.requestId)) {
      return booking.requestId;
    }
    if (!booking && isValidUuid(paramId)) {
      return paramId;
    }
    return null;
  }, [hydrated, booking, paramId]);

  const { request, loading, error } = useMatchingStatus(pollId);
  const [selectedAdvisorWorker, setSelectedAdvisorWorker] =
    useState<CandidateWorker | null>(null);
  const [dispatchedJobId, setDispatchedJobId] = useState<string | null>(null);

  const deterministicCandidates = useMemo(() => {
    if (!hydrated) return [];
    const category = booking?.category || request?.serviceCatalog?.category || 'ELECTRICIAN';
    const societyId = booking?.cooperativeId || request?.cooperativeId;
    const verifiedInCategory = verifiedWorkers.filter(
      (worker) => worker.categoryCode === category
    );
    return scoreDeterministicWorkers(verifiedInCategory, societyId);
  }, [hydrated, verifiedWorkers, booking?.category, booking?.cooperativeId, request?.serviceCatalog?.category, request?.cooperativeId]);

  const assignWorkerToBooking = (
    workerId: string,
    workerName: string,
    categoryCode: BookingRecord['category'],
    cooperativeId: string,
    cooperativeName: string,
    hourlyRate: number
  ) => {
    if (booking) {
      const updated = acceptJobOffer(booking.id, workerId, workerName);
      if (updated) {
        setBooking(updated);
        setDispatchedJobId(updated.id);
        return;
      }
    }

    const session = getSession();
    const created = addBooking({
      requestId: paramId,
      customerId: session.customerId || 'c-101',
      customerName: session.name,
      customerPhone: session.phone,
      workerId,
      workerName,
      serviceId: request?.serviceCatalogId,
      serviceName:
        request?.serviceCatalog?.name || formatCategoryLabel(categoryCode),
      category: categoryCode,
      cooperativeId,
      cooperativeName,
      urgency: request?.type || 'EMERGENCY',
      status: 'ACCEPTED',
      address:
        request?.address ||
        'Flat 402, Green Glen Layout, Bellandur, Bangalore 560103',
      estimatedHours: request?.estimatedHours || 2,
      amount: hourlyRate * (request?.estimatedHours || 2),
    });
    setBooking(created);
    setDispatchedJobId(created.id);
  };

  const handleSelectWorkerFromChatbot = (worker: CandidateWorker) => {
    setSelectedAdvisorWorker(worker);
    assignWorkerToBooking(
      worker.id,
      worker.name,
      worker.categoryCode,
      worker.cooperativeId,
      worker.society,
      worker.hourlyRate
    );
  };

  const handleDeterministicAssign = (worker: WorkerProfile) => {
    const categoryInfo = SERVICE_CATEGORIES.find(
      (c) => c.code === worker.categoryCode
    );
    const rate = categoryInfo?.baseRateMin ?? 300;
    assignWorkerToBooking(
      worker.id,
      worker.fullName,
      worker.categoryCode,
      worker.cooperativeId,
      worker.cooperativeName,
      rate
    );
  };

  const handleCancelRequest = () => {
    if (!booking) return;
    const cancelled = updateBookingStatus(booking.id, 'CANCELLED');
    if (cancelled) {
      setBooking(cancelled);
    }
  };

  const currentStatus =
    request?.job?.status || booking?.status || 'PENDING';

  const activeJobId =
    dispatchedJobId ||
    request?.job?.id ||
    (booking && booking.workerId ? booking.id : undefined);

  const summaryServiceName =
    booking?.serviceName ||
    request?.serviceCatalog?.name ||
    'Verified Cooperative Service';
  const summaryUrgency = booking?.urgency || request?.type || 'EMERGENCY';
  const summaryAddress =
    booking?.address ||
    request?.address ||
    'Flat 402, Green Glen Layout, Bellandur, Bangalore 560103';
  const summaryAmount = booking?.amount;

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] py-10 md:py-14 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Link
            href="/booking"
            className="text-xs font-heading font-bold text-[#475569] hover:text-[#0D1829] flex items-center gap-1.5 transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" /> Back to Booking Form
          </Link>
          <div className="flex items-center gap-2">
            <span className="badge-pill bg-[#D1FAE5] text-[#047857] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
              Deterministic PostGIS Dispatch Room
            </span>
          </div>
        </div>

        {loading && (
          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 animate-pulse">
            Checking live PostGIS matching queue...
          </div>
        )}

        {error && (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium">
            Cooperative Preview Mode: Running local deterministic rules matcher for request{' '}
            <strong className="font-mono">{paramId}</strong>.
          </div>
        )}

        {/* Confirmed Dispatch Banner */}
        {hydrated && activeJobId && (booking?.workerName || selectedAdvisorWorker) && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 shadow-sm flex items-center justify-between flex-wrap gap-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0E2150] text-white flex items-center justify-center font-bold text-sm">
                {getInitials(
                  booking?.workerName || selectedAdvisorWorker?.name || 'Worker'
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-heading font-bold text-sm text-[#0E2150]">
                    {booking?.workerName || selectedAdvisorWorker?.name} Assigned!
                  </h4>
                  <StatusBadge status={currentStatus} />
                </div>
                <p className="text-xs text-emerald-800">
                  {booking?.cooperativeName || selectedAdvisorWorker?.society}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/job-tracking/${activeJobId}`}
                className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5"
              >
                <span>Track Live GPS →</span>
              </Link>
              <Link
                href="/customer/bookings"
                className="px-3.5 py-2 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] text-white text-xs font-bold shadow-sm transition"
              >
                View in My Bookings
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Deterministic Status + Summary + Rules-Based Candidates */}
          <div className="lg:col-span-5 space-y-6">
            <MatchingStatusIndicator
              status={currentStatus}
              requestId={paramId}
              jobId={activeJobId}
            />

            <div className="card-base space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <h4 className="font-heading font-extrabold text-xs text-[#0D1829] uppercase tracking-wider">
                  Booking Summary
                </h4>
                <span className="label-style">0% Platform Fee</span>
              </div>

              <div className="text-xs font-sans text-[#475569] flex justify-between gap-2">
                <span>Trade Service:</span>
                <span className="font-heading font-bold text-[#0D1829] text-right">
                  {summaryServiceName}
                </span>
              </div>

              <div className="text-xs font-sans text-[#475569] flex justify-between gap-2">
                <span>Dispatch Type:</span>
                <span className="badge-pill bg-[#F1F5F9] text-[#0D1829]">
                  {summaryUrgency}
                </span>
              </div>

              {summaryAmount !== undefined && (
                <div className="text-xs font-sans text-[#475569] flex justify-between gap-2">
                  <span>Estimated Payout:</span>
                  <span className="font-heading font-bold text-[#047857]">
                    {formatINR(summaryAmount)}
                  </span>
                </div>
              )}

              <div className="text-xs font-sans text-[#475569] flex justify-between gap-2">
                <span>Destination:</span>
                <span className="font-medium text-[#0D1829] text-right max-w-[200px]">
                  {summaryAddress}
                </span>
              </div>

              {booking && (booking.status === 'PENDING' || booking.status === 'MATCHED') && (
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCancelRequest}
                    className="w-full py-2 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition"
                  >
                    Cancel Service Request
                  </button>
                </div>
              )}
            </div>

            {/* Rule A3: Independent Deterministic Rules Matcher (No AI Dependency) */}
            <div className="card-base bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="w-4 h-4 text-[#059669]" />
                  <h4 className="font-heading font-bold text-sm text-[#0E2150]">
                    Deterministic Guild Queue
                  </h4>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-600">
                  Rule A3 Core
                </span>
              </div>

              {deterministicCandidates.length === 0 ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  No pre-verified artisan in this trade is currently available locally. Your request remains queued across nearby federation societies.
                </p>
              ) : (
                <div className="space-y-3">
                  {deterministicCandidates.map((worker, idx) => {
                    const isAssigned = booking?.workerId === worker.id;
                    return (
                      <div
                        key={worker.id}
                        className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                          isAssigned
                            ? 'bg-emerald-50 border-emerald-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-heading font-bold text-slate-900">
                              #{idx + 1} {worker.fullName}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {worker.nsqfLevel} • {worker.cooperativeName}
                            </p>
                          </div>
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#0E2150] text-white text-[10px]">
                            {worker.deterministicScore}%
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-700 font-semibold">
                            <StarIcon className="w-3.5 h-3.5 text-amber-500 fill-current" />
                            {worker.rating} ({worker.completedJobs} jobs) • ~{worker.etaMinutes}m
                          </span>

                          {isAssigned ? (
                            <span className="inline-flex items-center gap-1 text-[#047857] font-bold">
                              <CheckCircleIcon className="w-3.5 h-3.5" /> Assigned
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={currentStatus === 'CANCELLED'}
                              onClick={() => handleDeterministicAssign(worker)}
                              className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white font-bold transition"
                            >
                              Assign Match
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Advisory Sahayak AI Chatbot */}
          <div className="lg:col-span-7">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SparklesIcon className="w-4 h-4 text-emerald-600" />
                <h3 className="font-heading font-bold text-sm text-[#0E2150]">
                  Sahayak AI Advisor (Optional Comparison)
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-600 font-mono">
                Advisory Only • Deterministic Core Above
              </span>
            </div>

            <WorkerRecommendationChatbot
              embedded
              isOpen
              defaultCategory={booking?.category}
              onSelectWorker={handleSelectWorkerFromChatbot}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
