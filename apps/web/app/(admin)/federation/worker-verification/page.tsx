'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CheckCircleIcon, XIcon, FileTextIcon } from '@/components/icons';
import { FEDERATION_DATA, WORKERS_DATA } from '@/data/mock-data';
import { getWorkers, subscribePlatform, verifyWorker } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { getInitials } from '@/lib/format';
import type { WorkerProfile } from '@/types/platform';

export default function FederationWorkerVerificationPage() {
  const [adminName, setAdminName] = useState('Karnataka Apex Federation');
  const [workers, setWorkers] = useState<WorkerProfile[]>(WORKERS_DATA);
  const [activeTab, setActiveTab] = useState('PENDING_REVIEW');
  const [activeWorker, setActiveWorker] = useState<WorkerProfile | null>(null);
  const [showDocPreview, setShowDocPreview] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      setAdminName(
        session.role === 'FEDERATION_ADMIN' ? session.name : 'Karnataka Apex Federation'
      );
      setWorkers(getWorkers());
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const isPendingReview = (w: WorkerProfile) =>
    w.verificationStatus === 'PENDING' || w.verificationStatus === 'UNDER_REVIEW';

  const pendingWorkers = workers.filter(isPendingReview);
  const verifiedWorkers = workers.filter((w) => w.verificationStatus === 'VERIFIED');
  const rejectedWorkers = workers.filter((w) => w.verificationStatus === 'REJECTED');

  const filteredWorkers = workers.filter((w) => {
    if (activeTab === 'PENDING_REVIEW') return isPendingReview(w);
    if (activeTab === 'VERIFIED') return w.verificationStatus === 'VERIFIED';
    if (activeTab === 'REJECTED') return w.verificationStatus === 'REJECTED';
    return true;
  });

  const openModal = (worker: WorkerProfile) => {
    setActiveWorker(worker);
    setShowDocPreview(false);
    setShowRejectBox(false);
    setRejectionReason('');
    setRejectError(null);
  };

  const closeModal = () => {
    setActiveWorker(null);
    setShowDocPreview(false);
    setShowRejectBox(false);
    setRejectionReason('');
    setRejectError(null);
  };

  const handleApprove = (id: string) => {
    const updated = verifyWorker(id, 'VERIFIED');
    if (updated) {
      setFeedback(
        `Approved ${updated.fullName} and issued cooperative guild trade license (${updated.cooperativeName}).`
      );
    }
    closeModal();
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorker) return;

    const trimmed = rejectionReason.trim();
    if (trimmed.length < 5) {
      setRejectError('Please specify a clear rejection reason (minimum 5 characters).');
      return;
    }

    const updated = verifyWorker(activeWorker.id, 'REJECTED', trimmed);
    if (updated) {
      setFeedback(`Rejected KYC application for ${updated.fullName}. Audit reason recorded.`);
    }
    closeModal();
  };

  const columns: Column<WorkerProfile>[] = [
    {
      header: 'Artisan Candidate',
      accessor: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#0E2150] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
            {getInitials(row.fullName)}
          </div>
          <div>
            <p className="font-bold text-slate-900">{row.fullName}</p>
            <p className="text-[10px] text-slate-600">{row.phone}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Society & Federation',
      accessor: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.cooperativeName}</p>
          <span className="text-[10px] text-slate-600">{FEDERATION_DATA.name}</span>
        </div>
      ),
    },
    {
      header: 'Trade Skill',
      accessor: (row) => (
        <div>
          <span className="font-semibold text-slate-900">{row.category}</span>
          <span className="block text-[10px] text-slate-600">{row.nsqfLevel}</span>
        </div>
      ),
    },
    {
      header: 'KYC Documents (S3/MinIO)',
      accessor: () => (
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-700">
          <FileTextIcon className="w-3.5 h-3.5 text-slate-500" />
          <span>Aadhaar + Skill Certificate</span>
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => <StatusBadge status={row.verificationStatus} />,
    },
    {
      header: 'Action',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => openModal(row)}
          className="px-3 py-1 rounded bg-[#0E2150] text-white text-[11px] font-bold hover:bg-[#1A3470]"
        >
          Inspect Credentials
        </button>
      ),
    },
  ];

  const canReview = activeWorker ? isPendingReview(activeWorker) : false;

  return (
    <DashboardLayout
      role="FEDERATION_ADMIN"
      userName={adminName}
      userSubtitle={FEDERATION_DATA.name}
      title="Worker KYC Verification & Licensing Queue"
      subtitle="Audit Aadhaar consent records and issue official cooperative guild trade licenses."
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

      <DataTable
        title="Cooperative KYC Verification Ledger"
        subtitle="Rule A6: KYC documents stored in MinIO/S3 object storage only (no database blobs)."
        columns={columns}
        data={filteredWorkers}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.fullName} ${row.phone} ${row.category} ${row.cooperativeName} ${row.verificationStatus}`
        }
        filterTabs={[
          { label: 'Pending Review', value: 'PENDING_REVIEW', count: pendingWorkers.length },
          { label: 'Verified', value: 'VERIFIED', count: verifiedWorkers.length },
          { label: 'Rejected', value: 'REJECTED', count: rejectedWorkers.length },
          { label: 'All Candidates', value: 'ALL', count: workers.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search candidate name, trade, society..."
      />

      {/* Verification Modal */}
      {activeWorker && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    KYC Audit • {activeWorker.id.toUpperCase()}
                  </span>
                  <StatusBadge status={activeWorker.verificationStatus} />
                </div>
                <h3 className="font-heading font-bold text-lg text-[#0E2150] mt-1">
                  {activeWorker.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p>
                <strong>Affiliated Society:</strong> {activeWorker.cooperativeName}
              </p>
              <p>
                <strong>Trade &amp; NSQF:</strong> {activeWorker.category} ({activeWorker.nsqfLevel})
              </p>
              <p>
                <strong>Phone:</strong> {activeWorker.phone}
              </p>
              <p>
                <strong>Aadhaar Consent ID:</strong>{' '}
                <span className="font-mono">
                  {activeWorker.aadhaarConsentId ||
                    `DPDPA-CONSENT-${activeWorker.id.toUpperCase()}-2026`}
                </span>
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[11px] text-slate-700 break-all">
                  <strong>S3 URI:</strong>{' '}
                  {activeWorker.kycDocUrl ||
                    `minio://coop-documents/kyc/${activeWorker.id}/aadhaar_masked.pdf`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDocPreview((prev) => !prev)}
                  className="px-2.5 py-1 rounded bg-white border border-slate-300 text-[11px] font-bold text-[#0E2150] hover:bg-slate-100 shrink-0"
                >
                  {showDocPreview ? 'Hide Preview' : 'Preview Document'}
                </button>
              </div>
            </div>

            {showDocPreview && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1 text-slate-800">
                <p className="font-bold text-[#0E2150]">
                  MinIO / S3 Presigned Object Preview (Masked Aadhaar + NSQF)
                </p>
                <p>
                  <strong>Holder:</strong> {activeWorker.fullName} • <strong>Aadhaar:</strong>{' '}
                  XXXX-XXXX-4829 (Masked)
                </p>
                <p>
                  <strong>NSQF Skill Doc:</strong> {activeWorker.nsqfLevel} •{' '}
                  <strong>Consent:</strong> DPDPA 2023 Verified
                </p>
              </div>
            )}

            {activeWorker.verificationStatus === 'REJECTED' && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                <p className="font-bold">Rejection Reason Recorded</p>
                <p>{activeWorker.rejectionReason || 'KYC verification declined.'}</p>
              </div>
            )}

            {activeWorker.verificationStatus === 'VERIFIED' && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <strong>Guild License Active:</strong> Credentials already verified and approved.
              </div>
            )}

            {canReview && showRejectBox && (
              <form onSubmit={handleConfirmReject} className="space-y-3 text-xs" noValidate>
                <div>
                  <label
                    htmlFor="kyc-rejection-reason"
                    className="block font-bold text-slate-700 uppercase tracking-wider mb-1"
                  >
                    Mandatory Rejection Reason
                  </label>
                  <textarea
                    id="kyc-rejection-reason"
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => {
                      setRejectionReason(e.target.value);
                      if (rejectError) setRejectError(null);
                    }}
                    placeholder="Explain which KYC or skill certificate failed inspection..."
                    className="w-full p-2.5 rounded-lg border border-rose-200 bg-white text-slate-900"
                  />
                  {rejectError && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-700">
                      {rejectError}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRejectBox(false);
                      setRejectError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between pt-2">
              {canReview && !showRejectBox ? (
                <button
                  type="button"
                  onClick={() => setShowRejectBox(true)}
                  className="px-4 py-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold hover:bg-rose-100"
                >
                  Reject Application
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                {canReview && !showRejectBox && (
                  <button
                    type="button"
                    onClick={() => handleApprove(activeWorker.id)}
                    className="px-5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-xs"
                  >
                    Approve &amp; Issue Guild License
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
