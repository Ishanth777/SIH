'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { CheckCircleIcon } from '@/components/icons';
import { BOOKINGS_DATA, WORKERS_DATA } from '@/data/mock-data';
import {
  acceptJobOffer,
  getBookings,
  rejectJobOffer,
  subscribeBookings,
  updateBookingStatus,
} from '@/data/bookings-store';
import { getWorkerById, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatDate, formatINR } from '@/lib/format';
import type { BookingRecord, WorkerProfile } from '@/types/platform';

export default function WorkerJobsPage() {
  const [worker, setWorker] = useState<WorkerProfile>(WORKERS_DATA[0]);
  const [bookings, setBookings] = useState<BookingRecord[]>(BOOKINGS_DATA);
  const [activeTab, setActiveTab] = useState('ALL');
  const [declinedIds, setDeclinedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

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

  const availableOffers = bookings.filter(
    (b) =>
      b.cooperativeId === worker.cooperativeId &&
      b.status === 'PENDING' &&
      !declinedIds.includes(b.id)
  );

  const workerBookings = bookings.filter((b) => b.workerId === worker.id);

  const filteredHistory = workerBookings.filter((b) => {
    if (activeTab === 'ACTIVE') {
      return b.status === 'MATCHED' || b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS';
    }
    if (activeTab === 'COMPLETED') {
      return b.status === 'COMPLETED';
    }
    return true;
  });

  const handleAccept = (offer: BookingRecord) => {
    const updated = acceptJobOffer(offer.id, worker.id, worker.fullName);
    if (updated) {
      setFeedback(`Job ${updated.id} accepted and moved to your active dispatch roster.`);
    }
  };

  const handleDecline = (offer: BookingRecord) => {
    rejectJobOffer(offer.id);
    setDeclinedIds((prev) => (prev.includes(offer.id) ? prev : [...prev, offer.id]));
    setFeedback(`Job offer ${offer.id} declined and returned to the cooperative pool.`);
  };

  const handleStatusUpdate = (job: BookingRecord, nextStatus: 'IN_PROGRESS' | 'COMPLETED') => {
    const updated = updateBookingStatus(job.id, nextStatus);
    if (updated) {
      setFeedback(`Job ${updated.id} updated to ${nextStatus.replace(/_/g, ' ')}.`);
    }
  };

  const columns: Column<BookingRecord>[] = [
    {
      header: 'Job ID',
      accessor: (row) => (
        <span className="font-mono font-bold text-xs text-[#0E2150]">{row.id}</span>
      ),
    },
    {
      header: 'Service & Schedule',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[11px] text-slate-600">
            {row.categoryLabel} • {row.urgency} • {formatDate(row.scheduledDate)} ({row.scheduledTime})
          </p>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessor: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.customerName}</p>
          <p className="text-[10px] text-slate-600">{row.customerPhone}</p>
        </div>
      ),
    },
    {
      header: 'Location',
      accessor: (row) => (
        <div className="max-w-xs space-y-0.5">
          <p className="text-slate-700 truncate">{row.address}</p>
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(row.address)}`}
            target="_blank"
            rel="noreferrer"
            className="text-[10px] font-semibold text-[#047857] hover:underline"
          >
            Open Maps →
          </a>
        </div>
      ),
    },
    {
      header: 'Earnings (100%)',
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
        <div className="flex items-center gap-2">
          {row.status === 'ACCEPTED' && (
            <button
              type="button"
              onClick={() => handleStatusUpdate(row, 'IN_PROGRESS')}
              className="px-2.5 py-1 rounded bg-[#0E2150] text-white text-[11px] font-bold hover:bg-[#1A3470]"
            >
              Start Job
            </button>
          )}
          {row.status === 'IN_PROGRESS' && (
            <button
              type="button"
              onClick={() => handleStatusUpdate(row, 'COMPLETED')}
              className="px-2.5 py-1 rounded bg-[#059669] text-white text-[11px] font-bold hover:bg-[#047857]"
            >
              Mark Complete
            </button>
          )}
          {row.status === 'COMPLETED' && (
            <span className="text-[11px] font-semibold text-slate-500">Signed Off</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      role="WORKER"
      userName={worker.fullName}
      userSubtitle={`${worker.category} • ${worker.cooperativeName}`}
      title="Available Jobs & Dispatch History"
      subtitle="Accept nearby cooperative job offers and manage your active and completed dispatches."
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

      {/* 1. Open Dispatch Offers (PENDING) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-base text-[#0E2150]">
              Available Job Offers ({availableOffers.length})
            </h2>
            <p className="text-xs text-slate-600">
              Scoped strictly to {worker.cooperativeName} via PostGIS dispatch.
            </p>
          </div>
        </div>

        {availableOffers.length === 0 ? (
          <EmptyState
            title="No Available Job Offers Right Now"
            description="New household service requests dispatched within your cooperative will appear here immediately."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {availableOffers.map((offer) => (
              <div
                key={offer.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#0E2150]">{offer.id}</span>
                    <StatusBadge status={offer.status} />
                    <StatusBadge status={offer.urgency === 'EMERGENCY' ? 'HIGH' : 'LOW'} />
                    {offer.category === worker.categoryCode && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Skill Match: {offer.categoryLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-base text-[#0E2150]">
                    {offer.serviceName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Customer: <strong className="text-slate-900">{offer.customerName}</strong> •{' '}
                    {offer.scheduledDate}, {offer.scheduledTime}
                  </p>
                  <p className="text-xs text-slate-600">
                    Location: {offer.address}{' '}
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(offer.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#047857] font-semibold hover:underline ml-1"
                    >
                      View Map →
                    </a>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-left lg:text-right mr-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Fair Wage (0% Fee)
                    </span>
                    <span className="font-heading font-black text-lg text-[#0E2150]">
                      {formatINR(offer.amount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDecline(offer)}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAccept(offer)}
                    className="px-5 py-2 rounded-lg bg-[#059669] text-white text-xs font-bold hover:bg-[#047857] transition shadow-xs"
                  >
                    Accept Offer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Assigned Jobs History */}
      <DataTable
        title="My Jobs History & Active Dispatches"
        subtitle={`Showing assigned dispatches for ${worker.fullName}`}
        columns={columns}
        data={filteredHistory}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.id} ${row.serviceName} ${row.categoryLabel} ${row.customerName} ${row.address} ${row.status}`
        }
        searchPlaceholder="Search job ID, customer, address, status..."
        filterTabs={[
          { label: 'All Jobs', value: 'ALL', count: workerBookings.length },
          {
            label: 'Active',
            value: 'ACTIVE',
            count: workerBookings.filter(
              (b) => b.status === 'MATCHED' || b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS'
            ).length,
          },
          {
            label: 'Completed',
            value: 'COMPLETED',
            count: workerBookings.filter((b) => b.status === 'COMPLETED').length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </DashboardLayout>
  );
}
