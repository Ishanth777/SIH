'use client';

import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ShieldCheckIcon, CheckCircleIcon, AlertCircleIcon } from '@/components/icons';
import { getBookings, subscribeBookings } from '@/data/bookings-store';
import { addDispute, getDisputes, subscribePlatform } from '@/data/platform-store';
import { DEFAULT_DEMO_SESSIONS, getSession, subscribeAuth } from '@/data/auth-store';
import type { AuthSession, BookingRecord, DisputeRecord, DisputeType } from '@/types/platform';
import { DEFAULT_SOCIETY_ID } from '@/data/mock-data';

function mapReasonToDisputeType(reason: string): DisputeType {
  const lower = reason.toLowerCase();
  if (lower.includes('billing') || lower.includes('upi') || lower.includes('payment')) {
    return 'PAYMENT';
  }
  if (lower.includes('rating')) {
    return 'RATING';
  }
  return 'SERVICE_QUALITY';
}

export default function CustomerSupportPage() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession>(DEFAULT_DEMO_SESSIONS.CUSTOMER);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);

  const [bookingId, setBookingId] = useState('GENERAL');
  const [reason, setReason] = useState('Service Quality / Billing Query');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<DisputeRecord | null>(null);

  useEffect(() => {
    const sync = () => {
      const currentSession = getSession();
      setSession(currentSession);
      const customerId = currentSession.customerId || 'c-101';
      const userBookings = getBookings({ customerId });
      setBookings(userBookings);
      setBookingId((prev) => {
        if (prev !== 'GENERAL' && userBookings.some((b) => b.id === prev)) {
          return prev;
        }
        return userBookings[0]?.id || 'GENERAL';
      });
      const allDisputes = getDisputes();
      setDisputes(
        allDisputes.filter(
          (d) => d.customerId === customerId || d.customerName === currentSession.name
        )
      );
      setHydrated(true);
    };

    sync();
    const unsubBookings = subscribeBookings(sync);
    const unsubPlatform = subscribePlatform(sync);
    const unsubAuth = subscribeAuth(sync);
    return () => {
      unsubBookings();
      unsubPlatform();
      unsubAuth();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedDetails = details.trim();
    if (trimmedDetails.length < 10) {
      setError('Please describe your issue in at least 10 characters.');
      return;
    }

    const selectedBooking = bookings.find((b) => b.id === bookingId);
    const dispute = addDispute({
      jobId: selectedBooking ? selectedBooking.id : 'GENERAL',
      type: mapReasonToDisputeType(reason),
      customerId: session.customerId || 'c-101',
      customerName: session.name,
      workerId: selectedBooking?.workerId,
      workerName: selectedBooking?.workerName || 'Society Help Desk',
      serviceName: selectedBooking?.serviceName || reason,
      cooperativeId:
        selectedBooking?.cooperativeId || session.cooperativeId || DEFAULT_SOCIETY_ID,
      cooperativeName:
        selectedBooking?.cooperativeName ||
        session.cooperativeName ||
        'Bangalore South Labour Cooperative Society',
      reason: `${reason}: ${trimmedDetails}`,
      amountInDispute: selectedBooking?.amount || 0,
    });

    setCreatedTicket(dispute);
    setDetails('');
  };

  return (
    <DashboardLayout
      role="CUSTOMER"
      userName={session.name}
      userSubtitle={session.subtitle}
      title="Help Desk & Cooperative Ombudsman"
      subtitle="Transparent grievance resolution backed by registered cooperative bylaws."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form & My Tickets */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#0E2150]">
                File an Inquiry or Grievance
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Your claim is logged directly with the Ombudsman at your Cooperative Society.
              </p>
            </div>

            {createdTicket ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircleIcon className="w-8 h-8 text-emerald-700 mx-auto" />
                <h3 className="font-heading font-bold text-base text-emerald-950">
                  Grievance Ticket Created
                </h3>
                <p className="text-xs text-emerald-900 max-w-md mx-auto">
                  Ticket <strong className="font-mono">#{createdTicket.id}</strong> (Job{' '}
                  {createdTicket.jobId}) has been logged with{' '}
                  <strong>{createdTicket.cooperativeName}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setCreatedTicket(null)}
                  className="mt-2 text-xs font-bold text-emerald-950 underline"
                >
                  Submit another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2"
                  >
                    <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="support-booking"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-heading"
                  >
                    Related Booking ID
                  </label>
                  <select
                    id="support-booking"
                    value={bookingId}
                    onChange={(e) => setBookingId(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-[#0E2150] text-slate-800"
                  >
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.serviceName} ({b.status.replace(/_/g, ' ')})
                      </option>
                    ))}
                    <option value="GENERAL">General Platform Inquiry</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="support-reason"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-heading"
                  >
                    Issue Category
                  </label>
                  <select
                    id="support-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-[#0E2150] text-slate-800"
                  >
                    <option>Service Quality / Billing Query</option>
                    <option>Artisan Arrival Delay</option>
                    <option>Scope of Work Discrepancy</option>
                    <option>UPI Payment Settlement Assistance</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="support-details"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-heading"
                  >
                    Description of Issue
                  </label>
                  <textarea
                    id="support-details"
                    required
                    rows={4}
                    maxLength={1000}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Please describe the issue in detail (minimum 10 characters)..."
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-[#0E2150] text-slate-800"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-lg bg-[#0E2150] hover:bg-[#1A3470] text-white text-xs font-bold shadow-sm transition"
                  >
                    Submit Grievance to Ombudsman
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Customer Filed Tickets */}
          {hydrated && disputes.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-heading font-bold text-sm text-[#0E2150]">
                My Filed Grievances ({disputes.length})
              </h3>
              <div className="divide-y divide-slate-100 space-y-3">
                {disputes.map((ticket) => (
                  <div key={ticket.id} className="pt-3 first:pt-0 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0E2150]">
                        {ticket.id} • Ref {ticket.jobId}
                      </span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <p className="text-slate-700">{ticket.reason}</p>
                    <p className="text-[11px] text-slate-500">
                      Filed {ticket.filedDate} • {ticket.cooperativeName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-heading font-bold text-sm text-[#0E2150]">
              Cooperative Helpline
            </h3>
            <div className="space-y-2 text-xs text-slate-600">
              <p>
                <strong>Bangalore District Toll-Free:</strong> 1800-425-9876
              </p>
              <p>
                <strong>Operating Hours:</strong> 8:00 AM – 8:00 PM (Daily)
              </p>
              <p>
                <strong>Ombudsman Office:</strong> 3rd Floor, Cooperative Bhawan, Bangalore
              </p>
            </div>
          </div>

          <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-6 space-y-2 text-xs text-emerald-950">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheckIcon className="w-4 h-4 text-emerald-700" />
              <span>Cooperative Guarantee</span>
            </div>
            <p className="leading-relaxed">
              Every verified booking is covered by the Cooperative Dispute Resolution Charter. In case of unsatisfactory work, re-service or full reimbursement is guaranteed by the Society reserve fund.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
