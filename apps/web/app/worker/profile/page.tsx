'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ShieldCheckIcon, FileTextIcon, XIcon } from '@/components/icons';
import { DISPUTES_DATA, FEDERATION_DATA, WORKERS_DATA } from '@/data/mock-data';
import {
  getDisputes,
  getWorkerById,
  subscribePlatform,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { getInitials } from '@/lib/format';
import type { DisputeRecord, WorkerProfile } from '@/types/platform';

export default function WorkerProfilePage() {
  const [worker, setWorker] = useState<WorkerProfile>(WORKERS_DATA[0]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>(DISPUTES_DATA);
  const [showDocPreview, setShowDocPreview] = useState(false);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const workerId =
        session.role === 'WORKER' && session.workerId
          ? session.workerId
          : WORKERS_DATA[0].id;
      setWorker(getWorkerById(workerId) || WORKERS_DATA[0]);
      setDisputes(getDisputes());
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const workerDisputes = disputes.filter(
    (d) => d.workerId === worker.id || d.workerName === worker.fullName
  );
  const unresolvedDisputes = workerDisputes.filter((d) => d.status !== 'RESOLVED').length;
  const grievanceRate =
    worker.completedJobs > 0
      ? ((workerDisputes.length / worker.completedJobs) * 100).toFixed(2)
      : '0.00';

  return (
    <DashboardLayout
      role="WORKER"
      userName={worker.fullName}
      userSubtitle={`${worker.category} • ${worker.cooperativeName}`}
      title="Artisan Guild Profile & Credentials"
      subtitle="Your verified cooperative licensing, skills certifications, and KYC record."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#0E2150] text-white flex items-center justify-center font-bold text-lg shrink-0">
                {getInitials(worker.fullName)}
              </div>
              <div>
                <h3 className="font-heading font-bold text-lg text-[#0E2150]">
                  {worker.fullName}
                </h3>
                <p className="text-xs text-slate-600">
                  {worker.phone} • Member since {worker.joinedDate}
                </p>
              </div>
            </div>
            <StatusBadge status={worker.verificationStatus} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <span className="text-slate-500 font-bold uppercase text-[10px]">
                Cooperative Guild
              </span>
              <p className="font-bold text-slate-900 text-sm">{worker.cooperativeName}</p>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 font-bold uppercase text-[10px]">
                Apex Federation
              </span>
              <p className="font-bold text-slate-900 text-sm">{FEDERATION_DATA.name}</p>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 font-bold uppercase text-[10px]">
                Primary Trade &amp; NSQF Level
              </span>
              <p className="font-bold text-slate-900 text-sm">
                {worker.category} • {worker.nsqfLevel}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 font-bold uppercase text-[10px]">
                Guild License &amp; DPDPA Consent
              </span>
              <p className="font-mono font-bold text-slate-900 text-sm">
                BG-KA-{worker.id.toUpperCase()}
              </p>
              <p className="font-mono text-[11px] text-slate-600">
                {worker.aadhaarConsentId || `DPDPA-CONSENT-${worker.id.toUpperCase()}-2026`}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-600">
                Uploaded KYC Documents (MinIO / S3 Storage)
              </h4>
              <button
                type="button"
                onClick={() => setShowDocPreview((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E2150] hover:underline"
              >
                <FileTextIcon className="w-3.5 h-3.5" />
                <span>{showDocPreview ? 'Hide MinIO Metadata' : 'Inspect MinIO Asset Reference'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">Aadhaar Card (Masked)</span>
                <StatusBadge status={worker.verificationStatus} />
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">NSQF / Trade Certificate</span>
                <StatusBadge status={worker.verificationStatus} />
              </div>
            </div>

            {showDocPreview && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0E2150] flex items-center gap-1.5">
                    <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
                    <span>Rule A6 Object Storage Verification</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDocPreview(false)}
                    aria-label="Close document preview"
                    className="p-1 text-slate-500 hover:text-slate-800"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-mono text-[11px] text-slate-700 break-all">
                  <strong>Bucket Path:</strong>{' '}
                  {worker.kycDocUrl || `minio://coop-documents/kyc/${worker.id}/aadhaar_masked.pdf`}
                </p>
                <p className="text-slate-600">
                  Stored encrypted in MinIO S3 object storage (zero database blob storage). Accessible only via short-lived presigned URLs.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Performance Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h4 className="font-heading font-bold text-sm text-[#0E2150]">Guild Quality Metrics</h4>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Customer Rating</span>
                <strong className="text-slate-900">
                  {worker.rating > 0 ? `${worker.rating} / 5.0` : 'New'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Verified Completions</span>
                <strong className="text-slate-900">{worker.completedJobs} Jobs</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Availability</span>
                <StatusBadge status={worker.isAvailable ? 'ONLINE' : 'OFFLINE'} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Grievance Rate</span>
                <strong className="text-slate-900">
                  {grievanceRate}% ({workerDisputes.length}{' '}
                  {workerDisputes.length === 1 ? 'case' : 'cases'}, {unresolvedDisputes} open)
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
