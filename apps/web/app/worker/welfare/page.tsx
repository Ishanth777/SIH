'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CheckCircleIcon } from '@/components/icons';
import {
  INITIAL_WELFARE_ENROLLMENTS,
  WELFARE_SCHEMES,
  WORKERS_DATA,
} from '@/data/mock-data';
import {
  enrollWelfareScheme,
  getWorkerById,
  getWorkerWelfareEnrollments,
  subscribePlatform,
} from '@/data/platform-store';
import { getSession, subscribeAuth } from '@/data/auth-store';
import { formatDate } from '@/lib/format';
import type {
  WelfareEnrollmentRecord,
  WelfareScheme,
  WorkerProfile,
} from '@/types/platform';

export default function WorkerWelfarePage() {
  const [worker, setWorker] = useState<WorkerProfile>(WORKERS_DATA[0]);
  const [enrollments, setEnrollments] = useState<WelfareEnrollmentRecord[]>(
    INITIAL_WELFARE_ENROLLMENTS.filter((e) => e.workerId === WORKERS_DATA[0].id)
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const session = getSession();
      const workerId =
        session.role === 'WORKER' && session.workerId
          ? session.workerId
          : WORKERS_DATA[0].id;
      const resolvedWorker = getWorkerById(workerId) || WORKERS_DATA[0];
      setWorker(resolvedWorker);
      setEnrollments(getWorkerWelfareEnrollments(resolvedWorker.id));
    };

    sync();
    const unsubAuth = subscribeAuth(sync);
    const unsubPlatform = subscribePlatform(sync);

    return () => {
      unsubAuth();
      unsubPlatform();
    };
  }, []);

  const isEligibleForScheme = (scheme: WelfareScheme): boolean => {
    if (worker.verificationStatus !== 'VERIFIED') return false;
    if (scheme.id === 'sch-03' && worker.completedJobs < 100) return false;
    return true;
  };

  const handleEnroll = (scheme: WelfareScheme) => {
    const created = enrollWelfareScheme(worker.id, scheme.id);
    setEnrollments(getWorkerWelfareEnrollments(worker.id));
    setFeedback(
      `Enrolled in ${scheme.name}. Certificate ID: ${created.certificateId}`
    );
  };

  const handleDownloadCertificate = (
    scheme: WelfareScheme,
    enrollment: WelfareEnrollmentRecord
  ) => {
    const certificateContent = [
      'BHARATGIG COOPERATIVE SOCIAL SECURITY CERTIFICATE',
      '=================================================',
      `Certificate ID : ${enrollment.certificateId}`,
      `Artisan Name   : ${worker.fullName} (${worker.id})`,
      `Phone          : ${worker.phone}`,
      `Cooperative    : ${worker.cooperativeName}`,
      `Trade          : ${worker.category} (${worker.nsqfLevel})`,
      '-------------------------------------------------',
      `Scheme         : ${scheme.name}`,
      `Category       : ${scheme.category}`,
      `Coverage       : ${scheme.coverage}`,
      `Premium        : ${scheme.premium}`,
      `Govt Support   : ${scheme.govtContribution}`,
      `Status         : ${enrollment.status}`,
      `Enrolled Date  : ${formatDate(enrollment.enrolledAt)}`,
      '=================================================',
      'Verified by Karnataka Apex Cooperative Labour Federation',
    ].join('\n');

    const blob = new Blob([certificateContent], {
      type: 'text/plain;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${enrollment.certificateId}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    setFeedback(`Downloaded Welfare ID Card / Certificate (${enrollment.certificateId}).`);
  };

  return (
    <DashboardLayout
      role="WORKER"
      userName={worker.fullName}
      userSubtitle={`${worker.category} • ${worker.cooperativeName}`}
      title="Cooperative Welfare & Insurance Schemes"
      subtitle="Social security benefits provided by your cooperative society and state federation."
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {WELFARE_SCHEMES.map((scheme) => {
          const enrollment = enrollments.find((e) => e.schemeId === scheme.id);
          const eligible = isEligibleForScheme(scheme);
          const badgeStatus = enrollment
            ? 'ENROLLED'
            : eligible
            ? 'ELIGIBLE'
            : 'PENDING';

          return (
            <div
              key={scheme.id}
              className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 uppercase tracking-wider">
                    {scheme.category}
                  </span>
                  <StatusBadge status={badgeStatus} />
                </div>

                <h3 className="font-heading font-bold text-base text-[#0E2150]">
                  {scheme.name}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{scheme.coverage}</p>

                <div className="pt-3 border-t border-slate-100 text-xs space-y-2 text-slate-600">
                  <p>
                    <strong className="text-slate-900">Premium Cost:</strong> {scheme.premium}
                  </p>
                  <p>
                    <strong className="text-slate-900">Govt Support:</strong>{' '}
                    {scheme.govtContribution}
                  </p>
                  <p>
                    <strong className="text-slate-900">Eligibility:</strong> {scheme.eligibility}
                  </p>
                  {enrollment && (
                    <p>
                      <strong className="text-slate-900">Certificate ID:</strong>{' '}
                      <span className="font-mono font-semibold text-[#0E2150]">
                        {enrollment.certificateId}
                      </span>{' '}
                      ({formatDate(enrollment.enrolledAt)})
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {enrollment ? (
                  <button
                    type="button"
                    onClick={() => handleDownloadCertificate(scheme, enrollment)}
                    className="w-full py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-[#0E2150] hover:bg-slate-100 transition"
                  >
                    Download Certificate / ID Card
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!eligible}
                    onClick={() => handleEnroll(scheme)}
                    className="w-full py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold transition"
                  >
                    {eligible
                      ? 'Enroll in Scheme (Cooperative Backed)'
                      : 'Requires Verified KYC / Job Threshold'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
