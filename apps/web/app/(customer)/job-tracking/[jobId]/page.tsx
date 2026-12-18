'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSocket } from '@/hooks/useSocket';
import {
  getBookingById,
  subscribeBookings,
  updateBookingStatus,
} from '@/data/bookings-store';
import { getWorkerById } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import type { BookingRecord, WorkerProfile } from '@/types/platform';
import type { SocketJobStatusPayload } from '@/types/matching.types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatINR, getInitials } from '@/lib/format';
import {
  ShieldCheckIcon,
  CreditCardIcon,
  StarIcon,
  ArrowLeftIcon,
  PhoneIcon,
  MapPinIcon,
  SendIcon,
  XIcon,
} from '@/components/icons';

type TrackingStage =
  | 'DISPATCHED'
  | 'ON_THE_WAY'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

function mapStatusToStage(status: BookingRecord['status']): TrackingStage {
  switch (status) {
    case 'PENDING':
    case 'MATCHED':
      return 'DISPATCHED';
    case 'ACCEPTED':
      return 'ON_THE_WAY';
    case 'IN_PROGRESS':
      return 'IN_PROGRESS';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'IN_PROGRESS';
  }
}

export default function JobTrackingPage({
  params,
}: {
  params: { jobId: string };
}) {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const { socket, isConnected } = useSocket(accessToken);

  useEffect(() => {
    const syncAuth = () => {
      setAccessToken(getSession().accessToken);
    };
    syncAuth();
    return subscribeAuth(syncAuth);
  }, []);

  const [hydrated, setHydrated] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [stage, setStage] = useState<TrackingStage>('ON_THE_WAY');
  const [distanceKm, setDistanceKm] = useState(2.3);
  const [etaSeconds, setEtaSeconds] = useState(420);
  const [bikePositionPercent, setBikePositionPercent] = useState(35);
  const [telemetry, setTelemetry] = useState({
    lat: 12.9344,
    lng: 77.6101,
    speed: 28,
  });

  const [showMessageDrawer, setShowMessageDrawer] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState<
    Array<{ id: string; text: string; time: string }>
  >([]);

  useEffect(() => {
    const sync = () => {
      const found = getBookingById(params.jobId);
      setBooking(found);
      if (found) {
        const nextStage = mapStatusToStage(found.status);
        setStage(nextStage);
        if (nextStage === 'COMPLETED') {
          setDistanceKm(0);
          setEtaSeconds(0);
          setBikePositionPercent(100);
        } else if (nextStage === 'IN_PROGRESS' || nextStage === 'ARRIVED') {
          setDistanceKm(0);
          setEtaSeconds(0);
          setBikePositionPercent(94);
        } else if (nextStage === 'DISPATCHED') {
          setBikePositionPercent(14);
        }
      }
      setHydrated(true);
    };

    sync();
    return subscribeBookings(sync);
  }, [params.jobId]);

  // Wire Socket.IO room & job:status updates cleanly
  useEffect(() => {
    if (!socket || !isConnected || !booking) return;

    socket.emit('job:join_room', { jobId: booking.id });

    const handleJobStatus = (payload: SocketJobStatusPayload) => {
      if (payload.jobId === booking.id) {
        updateBookingStatus(booking.id, payload.status);
      }
    };

    socket.on('job:status', handleJobStatus);

    return () => {
      socket.emit('job:leave_room', { jobId: booking.id });
      socket.off('job:status', handleJobStatus);
    };
  }, [socket, isConnected, booking]);

  // Animated route telemetry only while artisan is en route
  useEffect(() => {
    if (!booking || (stage !== 'ON_THE_WAY' && stage !== 'DISPATCHED')) {
      return;
    }

    const interval = setInterval(() => {
      setEtaSeconds((prev) => {
        if (prev <= 10) {
          setStage('ARRIVED');
          setDistanceKm(0);
          return 0;
        }
        return prev - 2;
      });

      setDistanceKm((prev) => {
        if (prev <= 0.1) return 0;
        return Number(Math.max(0, prev - 0.03).toFixed(2));
      });

      setBikePositionPercent((prev) => {
        if (prev >= 92) return 92;
        return Math.min(prev + 0.8, 92);
      });

      setTelemetry((prev) => ({
        lat: Number((prev.lat + (Math.random() - 0.5) * 0.0003).toFixed(4)),
        lng: Number((prev.lng + (Math.random() - 0.5) * 0.0003).toFixed(4)),
        speed: Math.floor(22 + Math.random() * 12),
      }));
    }, 1500);

    return () => clearInterval(interval);
  }, [booking, stage]);

  if (!hydrated) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 space-y-6">
        <div className="h-32 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] py-16 px-4">
        <div className="max-w-lg mx-auto">
          <EmptyState
            title="Service Dispatch Not Found"
            description={`We could not locate booking reference ${params.jobId} in your cooperative ledger.`}
            actionText="Back to My Bookings"
            actionHref="/customer/bookings"
          />
        </div>
      </div>
    );
  }

  const assignedWorker: WorkerProfile | undefined = booking.workerId
    ? getWorkerById(booking.workerId)
    : undefined;
  const workerDisplayName =
    assignedWorker?.fullName || booking.workerName || 'Awaiting Artisan Assignment';
  const workerPhoneHref = assignedWorker?.phone
    ? `tel:${assignedWorker.phone.replace(/\s+/g, '')}`
    : undefined;

  const handleSimulateArrival = () => {
    setStage('IN_PROGRESS');
    setDistanceKm(0);
    setEtaSeconds(0);
    setBikePositionPercent(94);
    updateBookingStatus(booking.id, 'IN_PROGRESS');
  };

  const handleMarkCompleted = () => {
    setStage('COMPLETED');
    setDistanceKm(0);
    setEtaSeconds(0);
    setBikePositionPercent(100);
    updateBookingStatus(booking.id, 'COMPLETED');
    router.push(`/payment/${booking.id}`);
  };

  const handleCancelBooking = () => {
    updateBookingStatus(booking.id, 'CANCELLED');
    setStage('CANCELLED');
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed) return;
    setDispatchNotes((prev) => [
      ...prev,
      {
        id: `note-${Date.now()}`,
        text: trimmed,
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);
    setMessageInput('');
  };

  const formatEta = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const clampedMarkerPercent = Math.min(Math.max(bikePositionPercent, 6), 94);

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Link
            href="/customer/bookings"
            className="text-xs font-heading font-bold text-[#475569] hover:text-[#0D1829] flex items-center gap-1.5 transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" /> Back to My Bookings
          </Link>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                isConnected
                  ? 'text-[#047857] bg-emerald-50 border-emerald-200'
                  : 'text-slate-700 bg-slate-100 border-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-[#059669] animate-pulse' : 'bg-amber-500'
                }`}
              />
              {isConnected ? 'Live Socket Connected' : 'Demo Telemetry Mode'}
            </span>
          </div>
        </div>

        {/* Header Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 font-mono">
                PostGIS Artisan Dispatch
              </span>
              <StatusBadge status={booking.status} />
            </div>
            <h1 className="text-2xl font-black font-heading text-[#0E2150] mt-0.5">
              {booking.serviceName}
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Booking Ref: <strong className="font-mono text-slate-900">{booking.id}</strong> •{' '}
              <span className="text-slate-700">{booking.cooperativeName}</span>
            </p>
          </div>

          <div className="sm:text-right sm:border-l sm:pl-6 border-slate-100">
            <span className="text-[11px] font-bold text-slate-600 uppercase">
              Dispatch Status
            </span>
            <p className="text-2xl font-black font-heading text-[#059669]">
              {stage === 'COMPLETED'
                ? 'Arrived & Done'
                : stage === 'CANCELLED'
                ? 'Cancelled'
                : stage === 'IN_PROGRESS' || stage === 'ARRIVED'
                ? 'On Site'
                : stage === 'DISPATCHED'
                ? 'Matching Queue'
                : formatEta(etaSeconds)}
            </p>
            <p className="text-xs text-slate-600 font-medium">
              {stage === 'ON_THE_WAY'
                ? `${distanceKm} km away • Speed: ${telemetry.speed} km/h`
                : stage === 'DISPATCHED'
                ? 'Awaiting cooperative artisan confirmation'
                : stage === 'CANCELLED'
                ? 'No charges applied'
                : 'At service location'}
            </p>
          </div>
        </div>

        {/* Route Map Canvas */}
        <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden border border-slate-800">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  stage === 'CANCELLED' ? 'bg-rose-400' : 'bg-emerald-400 animate-ping'
                }`}
              />
              <span className="text-xs font-bold font-mono text-emerald-400 uppercase tracking-wider">
                Telemetry: {booking.latitude ?? telemetry.lat}° N,{' '}
                {booking.longitude ?? telemetry.lng}° E
              </span>
            </div>
            <span className="text-[11px] text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
              Cooperative Fleet Radar
            </span>
          </div>

          <div className="relative h-48 sm:h-52 w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center px-12 sm:px-14">
            <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

            <div className="relative w-full h-2 bg-slate-800 rounded-full">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${clampedMarkerPercent}%` }}
              />

              {/* Moving Marker constrained cleanly inside track */}
              {stage !== 'CANCELLED' && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 ease-out z-20 flex flex-col items-center"
                  style={{ left: `${clampedMarkerPercent}%` }}
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-base shadow-lg ring-4 ring-emerald-500/30">
                    🛵
                  </div>
                  <span className="text-[10px] font-bold text-emerald-300 mt-1 whitespace-nowrap bg-slate-950/90 px-1.5 py-0.5 rounded border border-emerald-500/30">
                    {stage === 'ARRIVED' || stage === 'IN_PROGRESS' || stage === 'COMPLETED'
                      ? 'On Site'
                      : `${distanceKm} km`}
                  </span>
                </div>
              )}
            </div>

            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-md border-2 border-slate-900">
                Hub
              </div>
              <span className="text-[10px] text-slate-300 font-bold mt-1">Society</span>
            </div>

            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs shadow-md border-2 border-slate-900">
                <MapPinIcon className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] text-slate-300 font-bold mt-1">Home Pin</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div>
              <span className="text-slate-400">Service Location: </span>
              <strong className="text-white">{booking.address}</strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Scheduled:</span>
              <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-emerald-300 font-bold">
                {booking.scheduledDate} • {booking.scheduledTime}
              </span>
            </div>
          </div>
        </div>

        {/* Lifecycle Stepper */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-heading font-bold text-sm text-[#0E2150]">
            Service Lifecycle Status
          </h3>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            <div className="space-y-1">
              <div className="w-8 h-8 mx-auto rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center">
                ✓
              </div>
              <p className="font-bold text-slate-800 text-[11px]">Requested</p>
            </div>
            <div className="space-y-1">
              <div
                className={`w-8 h-8 mx-auto rounded-full font-bold flex items-center justify-center ${
                  stage === 'DISPATCHED'
                    ? 'bg-[#0E2150] text-white ring-4 ring-blue-100 animate-pulse'
                    : stage === 'CANCELLED'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {stage === 'DISPATCHED' ? '2' : '✓'}
              </div>
              <p className="font-bold text-slate-800 text-[11px]">Assigned</p>
            </div>
            <div className="space-y-1">
              <div
                className={`w-8 h-8 mx-auto rounded-full font-bold flex items-center justify-center ${
                  stage === 'ON_THE_WAY'
                    ? 'bg-[#0E2150] text-white ring-4 ring-blue-100 animate-pulse'
                    : stage === 'ARRIVED' || stage === 'IN_PROGRESS' || stage === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                3
              </div>
              <p className="font-bold text-slate-800 text-[11px]">On The Way</p>
            </div>
            <div className="space-y-1">
              <div
                className={`w-8 h-8 mx-auto rounded-full font-bold flex items-center justify-center ${
                  stage === 'IN_PROGRESS' || stage === 'ARRIVED'
                    ? 'bg-amber-500 text-white ring-4 ring-amber-100 animate-pulse'
                    : stage === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                4
              </div>
              <p className="font-bold text-slate-800 text-[11px]">In Progress</p>
            </div>
            <div className="space-y-1">
              <div
                className={`w-8 h-8 mx-auto rounded-full font-bold flex items-center justify-center ${
                  stage === 'COMPLETED'
                    ? 'bg-[#059669] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                5
              </div>
              <p className="font-bold text-slate-800 text-[11px]">Completed</p>
            </div>
          </div>
        </div>

        {/* Assigned Artisan Card & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0E2150] text-white flex items-center justify-center text-xl font-bold font-heading shadow-md">
                {booking.workerId ? getInitials(workerDisplayName) : '...'}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-heading font-black text-base text-[#0E2150]">
                    {workerDisplayName}
                  </h4>
                  {assignedWorker?.nsqfLevel && (
                    <span className="badge-pill bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {assignedWorker.nsqfLevel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {assignedWorker
                    ? `★ ${assignedWorker.rating} / 5.0 (${assignedWorker.completedJobs} verified jobs) • ${assignedWorker.category}`
                    : `${booking.categoryLabel} • Matching via cooperative roster`}
                </p>
                <p className="text-xs text-emerald-800 font-medium mt-0.5">
                  {booking.cooperativeName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {workerPhoneHref ? (
                <a
                  href={workerPhoneHref}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <PhoneIcon className="w-3.5 h-3.5" /> Call Artisan
                </a>
              ) : (
                <Link
                  href={`/request/${booking.id}/matching`}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#0E2150] text-white hover:bg-[#1A3470] text-xs font-bold transition text-center"
                >
                  Open Matching Room
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowMessageDrawer((prev) => !prev)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold transition"
              >
                Message
              </button>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-600">
                Dispatch Controls
              </span>
              <h4 className="font-heading font-bold text-xs text-[#0E2150] mt-0.5">
                Wage Estimate: {formatINR(booking.amount)}
              </h4>
            </div>

            {stage === 'CANCELLED' ? (
              <Link
                href="/booking"
                className="w-full py-2.5 px-3 rounded-xl bg-[#0E2150] text-white text-xs font-bold text-center"
              >
                Book Another Service
              </Link>
            ) : stage !== 'COMPLETED' ? (
              <div className="space-y-2">
                {stage === 'DISPATCHED' && (
                  <Link
                    href={`/request/${booking.id}/matching`}
                    className="block w-full py-2.5 px-3 rounded-xl bg-[#0E2150] hover:bg-[#1A3470] text-white text-xs font-bold text-center transition"
                  >
                    Assign Worker in Matching Room
                  </Link>
                )}
                {(stage === 'ON_THE_WAY' || stage === 'ARRIVED') && (
                  <button
                    type="button"
                    onClick={handleSimulateArrival}
                    className="w-full py-2.5 px-3 rounded-xl bg-blue-50 text-[#0E2150] hover:bg-blue-100 border border-blue-200 text-xs font-bold transition"
                  >
                    Mark Artisan Arrived
                  </button>
                )}
                {booking.workerId && (
                  <button
                    type="button"
                    onClick={handleMarkCompleted}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5"
                  >
                    <CreditCardIcon className="w-3.5 h-3.5" /> Complete &amp; Settle Payment
                  </button>
                )}
                {(stage === 'DISPATCHED' || stage === 'ON_THE_WAY') && (
                  <button
                    type="button"
                    onClick={handleCancelBooking}
                    className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href={`/payment/${booking.id}`}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition text-center flex items-center justify-center gap-1.5"
                >
                  <CreditCardIcon className="w-4 h-4" />
                  {booking.isPaid
                    ? 'View Settled Receipt'
                    : `Pay ${formatINR(booking.amount)} (₹0 Fee)`}
                </Link>
                {booking.isPaid && !booking.rating && (
                  <Link
                    href={`/feedback/${booking.id}`}
                    className="w-full py-2 px-3 rounded-xl border border-[#0E2150] text-[#0E2150] hover:bg-slate-50 text-xs font-bold text-center flex items-center justify-center gap-1.5"
                  >
                    <StarIcon className="w-3.5 h-3.5" /> Rate Artisan
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Inline Dispatch Note Drawer */}
        {showMessageDrawer && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-heading font-bold text-sm text-[#0E2150]">
                  Artisan Dispatch Notes ({booking.id})
                </h4>
                <p className="text-xs text-slate-600">
                  Send gate instructions or arrival notes directly to the dispatch log.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMessageDrawer(false)}
                aria-label="Close message drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>

            {dispatchNotes.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {dispatchNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-3"
                  >
                    <span className="text-slate-800">{note.text}</span>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">
                      {note.time}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSendNote} className="flex gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="e.g., Gate code #402, park near Block B visitor bay..."
                aria-label="Dispatch message to artisan"
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0E2150]"
              />
              <button
                type="submit"
                disabled={!messageInput.trim()}
                className="px-4 py-2 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <span>Send</span>
                <SendIcon className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Trust & Support Bar */}
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheckIcon className="w-4 h-4 text-emerald-700" />
            100% Wage Protection Guarantee • Covered under Cooperative Bylaws
          </span>
          <Link
            href="/customer/support"
            className="font-bold text-[#0E2150] hover:underline"
          >
            Need Help or File Grievance →
          </Link>
        </div>
      </div>
    </div>
  );
}
