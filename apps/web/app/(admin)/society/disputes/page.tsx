'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, Column } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CheckCircleIcon, XIcon } from '@/components/icons';
import { DEFAULT_SOCIETY_ID, DISPUTES_DATA, SOCIETIES_DATA } from '@/data/mock-data';
import { getDisputes, resolveDispute, subscribePlatform } from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatINR } from '@/lib/format';
import type {
  DisputeRecord,
  DisputeResolutionAction,
  SocietyRecord,
} from '@/types/platform';

export default function SocietyDisputesPage() {
  const [society, setSociety] = useState<SocietyRecord>(SOCIETIES_DATA[0]);
  const [adminName, setAdminName] = useState('Bangalore South Operations');
  const [disputes, setDisputes] = useState<DisputeRecord[]>(
    DISPUTES_DATA.filter((d) => d.cooperativeId === DEFAULT_SOCIETY_ID)
  );
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null);
  const [resolutionAction, setResolutionAction] =
    useState<DisputeResolutionAction>('REFUND_CUSTOMER');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const targetSocietyId =
        session.role === 'SOCIETY_ADMIN' && session.cooperativeId
          ? session.cooperativeId
          : DEFAULT_SOCIETY_ID;
      const resolvedSociety =
        SOCIETIES_DATA.find((s) => s.id === targetSocietyId) || SOCIETIES_DATA[0];
      setSociety(resolvedSociety);
      setAdminName(
        session.role === 'SOCIETY_ADMIN' ? session.name : 'Bangalore South Operations'
      );
      setDisputes(getDisputes({ cooperativeId: resolvedSociety.id }));
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const openModal = (dispute: DisputeRecord) => {
    setSelectedDispute(dispute);
    setResolutionAction(dispute.resolutionAction || 'REFUND_CUSTOMER');
    setNotes(dispute.resolutionNotes || '');
    setFormError(null);
  };

  const closeModal = () => {
    setSelectedDispute(null);
    setResolutionAction('REFUND_CUSTOMER');
    setNotes('');
    setFormError(null);
  };

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute) return;

    const trimmed = notes.trim();
    if (trimmed.length < 5) {
      setFormError('Please enter at least 5 characters explaining the arbitration decision.');
      return;
    }

    const updated = resolveDispute(selectedDispute.id, resolutionAction, trimmed);
    if (updated) {
      setFeedback(
        `Dispute ${updated.id} updated to ${updated.status} (${resolutionAction.replace(/_/g, ' ')}).`
      );
    }
    closeModal();
  };

  const openQueueCount = disputes.filter(
    (d) => d.status === 'OPEN' || d.status === 'UNDER_REVIEW' || d.status === 'ESCALATED'
  ).length;
  const resolvedCount = disputes.filter((d) => d.status === 'RESOLVED').length;

  const filteredDisputes = disputes.filter((d) => {
    if (activeTab === 'ACTIVE') {
      return d.status === 'OPEN' || d.status === 'UNDER_REVIEW' || d.status === 'ESCALATED';
    }
    if (activeTab === 'RESOLVED') return d.status === 'RESOLVED';
    return true;
  });

  const columns: Column<DisputeRecord>[] = [
    {
      header: 'Dispute ID',
      accessor: (row) => (
        <div>
          <span className="font-mono font-bold text-xs text-[#0E2150]">{row.id}</span>
          <span className="block text-[10px] text-slate-500">{row.filedDate}</span>
        </div>
      ),
    },
    {
      header: 'Job & Service',
      accessor: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.serviceName}</p>
          <p className="text-[10px] text-slate-600">
            Ref: {row.jobId} • {row.type.replace(/_/g, ' ')}
          </p>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessor: (row) => <span className="font-medium text-slate-900">{row.customerName}</span>,
    },
    {
      header: 'Artisan',
      accessor: (row) => <span className="font-medium text-slate-900">{row.workerName}</span>,
    },
    {
      header: 'Amount in Dispute',
      accessor: (row) => (
        <span className="font-bold text-slate-900">{formatINR(row.amountInDispute)}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Mediation',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => openModal(row)}
          className={`px-3 py-1 rounded text-[11px] font-bold transition ${
            row.status === 'RESOLVED'
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              : 'bg-[#0E2150] text-white hover:bg-[#1A3470]'
          }`}
        >
          {row.status === 'RESOLVED' ? 'View Resolution' : 'Arbitrate Claim'}
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout
      role="SOCIETY_ADMIN"
      userName={adminName}
      userSubtitle={society.name}
      title="Dispute Resolution & Ombudsman Desk"
      subtitle={`Arbitrate consumer-artisan claims for ${society.name} in accordance with cooperative bylaws.`}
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
        title="Active Grievances & Arbitration Queue"
        columns={columns}
        data={filteredDisputes}
        rowKey={(row) => row.id}
        searchValue={(row) =>
          `${row.id} ${row.jobId} ${row.serviceName} ${row.customerName} ${row.workerName} ${row.status}`
        }
        filterTabs={[
          { label: 'All Disputes', value: 'ALL', count: disputes.length },
          { label: 'Open & In Review', value: 'ACTIVE', count: openQueueCount },
          { label: 'Resolved', value: 'RESOLVED', count: resolvedCount },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search dispute ID, job ref, customer, artisan..."
      />

      {/* Arbitration / Resolution Inspection Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-500">
                    {selectedDispute.id} • {selectedDispute.jobId}
                  </span>
                  <StatusBadge status={selectedDispute.status} />
                </div>
                <h3 className="font-heading font-bold text-lg text-[#0E2150] mt-1">
                  {selectedDispute.status === 'RESOLVED'
                    ? 'Recorded Mediation Decision'
                    : 'Arbitrate Service Claim'}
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

            <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p>
                <strong>Customer:</strong> {selectedDispute.customerName}
              </p>
              <p>
                <strong>Artisan:</strong> {selectedDispute.workerName}
              </p>
              <p>
                <strong>Service Item:</strong> {selectedDispute.serviceName} (
                {selectedDispute.type.replace(/_/g, ' ')})
              </p>
              <p>
                <strong>Claim Reason:</strong> {selectedDispute.reason}
              </p>
              <p>
                <strong>Amount Contested:</strong> {formatINR(selectedDispute.amountInDispute)}
              </p>
            </div>

            {selectedDispute.status === 'RESOLVED' ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2">
                  <p className="font-bold flex items-center gap-1.5 text-emerald-800">
                    <CheckCircleIcon className="w-4 h-4" />
                    <span>
                      Action:{' '}
                      {(selectedDispute.resolutionAction || 'RESOLVED').replace(/_/g, ' ')}
                    </span>
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {selectedDispute.resolutionNotes || 'No additional notes recorded.'}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg bg-[#0E2150] text-white font-bold hover:bg-[#1A3470]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResolve} className="space-y-4 text-xs" noValidate>
                <div>
                  <label
                    htmlFor="ombudsman-action"
                    className="block font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                  >
                    Ombudsman Arbitration Decision
                  </label>
                  <select
                    id="ombudsman-action"
                    value={resolutionAction}
                    onChange={(e) =>
                      setResolutionAction(e.target.value as DisputeResolutionAction)
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  >
                    <option value="REFUND_CUSTOMER">
                      Full Refund to Customer from Society Reserve
                    </option>
                    <option value="RE_SERVICE">Issue Free Guild Re-Service Order</option>
                    <option value="DISMISS">
                      Dismiss Claim (Verified by GPS &amp; Task Checklist)
                    </option>
                    <option value="ESCALATE">
                      Escalate to State Federation Ombudsman
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="arbitration-notes"
                    className="block font-bold text-slate-700 uppercase tracking-wider mb-1 font-heading"
                  >
                    Arbitration Findings &amp; Rationale
                  </label>
                  <textarea
                    id="arbitration-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Enter official arbitration findings (minimum 5 characters)..."
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                  {formError && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-700">
                      {formError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] text-white font-bold"
                  >
                    Record Decision
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
