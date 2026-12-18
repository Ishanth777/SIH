'use client';

import React from 'react';
import Link from 'next/link';
import { JobStatus } from '../../types/matching.types';
import { StatusBadge } from '../common/StatusBadge';

interface MatchingStatusIndicatorProps {
  status?: JobStatus;
  requestId: string;
  jobId?: string;
}

const STATUS_HEADINGS: Record<JobStatus, string> = {
  PENDING: 'Locating Nearby Licensed Artisans...',
  MATCHED: 'Artisan Matched! Awaiting Confirmation...',
  ACCEPTED: 'Artisan Accepted & En Route!',
  IN_PROGRESS: 'Service Underway on Site',
  COMPLETED: 'Job Completed Successfully!',
  CANCELLED: 'Service Request Cancelled',
  DISPUTED: 'Job Marked Under Cooperative Review',
};

const STATUS_DESCRIPTIONS: Record<JobStatus, string> = {
  PENDING:
    'Deterministic PostGIS ST_DWithin matching is scanning verified cooperative members active in your service zone.',
  MATCHED:
    'A verified cooperative artisan has been ranked and notified. Confirm or await final acceptance.',
  ACCEPTED:
    'Your cooperative artisan has accepted this dispatch and is preparing to travel to your service pin.',
  IN_PROGRESS:
    'Your assigned artisan is actively performing the scheduled diagnostics and repair on site.',
  COMPLETED:
    'The work has been signed off as complete. You can settle payment or review your invoice.',
  CANCELLED:
    'This service request has been cancelled and removed from active dispatch.',
  DISPUTED:
    'A cooperative ombudsman is reviewing this job record under guild dispute bylaws.',
};

export const MatchingStatusIndicator: React.FC<MatchingStatusIndicatorProps> = ({
  status = 'PENDING',
  requestId,
  jobId,
}) => {
  const isScanning = status === 'PENDING' || status === 'MATCHED';
  const showTrackingCta =
    Boolean(jobId) &&
    (status === 'MATCHED' ||
      status === 'ACCEPTED' ||
      status === 'IN_PROGRESS' ||
      status === 'COMPLETED');

  const displayRequestId =
    requestId.length > 14 ? `${requestId.slice(0, 14)}...` : requestId;

  return (
    <div className="card-base text-center p-8 sm:p-10 flex flex-col items-center justify-center">
      {/* Radar Animation */}
      <div className="relative flex items-center justify-center w-24 h-24 mb-6">
        {isScanning && (
          <>
            <div className="absolute inset-0 rounded-full bg-[#D1FAE5] animate-ping opacity-60" />
            <div className="absolute inset-2 rounded-full bg-[#059669]/15 animate-pulse" />
          </>
        )}
        <div
          className={`relative flex items-center justify-center w-14 h-14 rounded-full text-white shadow-navy-btn text-2xl ${
            status === 'CANCELLED' || status === 'DISPUTED'
              ? 'bg-slate-700'
              : 'bg-gradient-to-br from-[#0E2150] to-[#1A3470]'
          }`}
          aria-hidden="true"
        >
          {status === 'COMPLETED' ? '✓' : status === 'CANCELLED' ? '✕' : '📡'}
        </div>
      </div>

      <span className="eyebrow mb-2">PostGIS Geo-Matching Engine</span>

      <div className="mb-3">
        <StatusBadge status={status} />
      </div>

      <h3 className="font-heading font-black text-2xl text-[#0D1829] mb-2 tracking-tight">
        {STATUS_HEADINGS[status] || STATUS_HEADINGS.PENDING}
      </h3>

      <p className="font-sans text-sm text-[#475569] max-w-md mx-auto mb-6 leading-relaxed">
        {STATUS_DESCRIPTIONS[status] || STATUS_DESCRIPTIONS.PENDING}
      </p>

      {showTrackingCta && jobId ? (
        <div className="w-full max-w-sm space-y-3">
          <Link
            href={`/job-tracking/${jobId}`}
            className="btn-action w-full py-3 px-6 text-sm uppercase tracking-wider flex items-center justify-center gap-2"
          >
            {status === 'COMPLETED'
              ? 'View Completed Job Summary →'
              : 'Track Live Artisan Progress →'}
          </Link>
          <div className="text-[11px] font-mono text-slate-600 font-bold">
            Dispatched Job ID: {jobId}
          </div>
        </div>
      ) : (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-heading font-bold text-[#475569]">
          <span
            className={`w-2 h-2 rounded-full ${
              isScanning ? 'bg-[#059669] animate-pulse' : 'bg-slate-400'
            }`}
          />
          <span>Request ID: {displayRequestId}</span>
        </div>
      )}
    </div>
  );
};
