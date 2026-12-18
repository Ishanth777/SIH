'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  StarIcon,
  CheckCircleIcon,
  ArrowLeftIcon,
  LoaderIcon,
  ShieldCheckIcon,
  AlertCircleIcon,
} from '@/components/icons';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  getBookingById,
  rateBooking,
  subscribeBookings,
} from '@/data/bookings-store';
import type { BookingRecord } from '@/types/platform';
import { apiPost, ApiClientError, isValidUuid } from '@/lib/api';

const RATING_LABELS: Record<number, string> = {
  5: 'Outstanding & Master Artisan',
  4: 'Good Quality Work',
  3: 'Satisfactory',
  2: 'Needs Improvement',
  1: 'Unsatisfactory Work',
};

export default function CustomerFeedbackPage({
  params,
}: {
  params: { jobId: string };
}) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const found = getBookingById(params.jobId);
      setBooking(found);
      setHydrated(true);
    };

    sync();
    return subscribeBookings(sync);
  }, [params.jobId]);

  if (!hydrated) {
    return (
      <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="w-full max-w-lg h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          <EmptyState
            title="Booking Not Found"
            description={`No cooperative job record found for ID "${params.jobId}".`}
            actionText="Back to My Bookings"
            actionHref="/customer/bookings"
          />
        </div>
      </div>
    );
  }

  const alreadyRated = typeof booking.rating === 'number' && booking.rating >= 1;
  const canRate = booking.status === 'COMPLETED';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!canRate) {
      setError('Only completed service jobs can be rated.');
      return;
    }

    setLoading(true);

    if (isValidUuid(booking.id)) {
      try {
        await apiPost(`/jobs/${booking.id}/rate`, {
          rating,
          comment: comment.trim() || undefined,
        });
      } catch (err: unknown) {
        if (err instanceof ApiClientError && err.statusCode !== 0) {
          setError(`${err.errorCode}: ${err.message}`);
          setLoading(false);
          return;
        }
        // Offline / preview fallback persists in bookings-store
      }
    }

    const result = rateBooking(booking.id, rating, comment);
    if (result.errorCode) {
      setError('Unable to record your rating right now.');
    } else if (result.booking) {
      setBooking(result.booking);
    }

    setLoading(false);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
      <div className="card-base w-full max-w-lg p-8 sm:p-10 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/customer/bookings"
            className="text-xs font-heading font-bold text-[#475569] hover:text-[#0D1829] flex items-center gap-1.5 transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" /> Back to My Bookings
          </Link>
          <StatusBadge status={booking.status} />
        </div>

        {alreadyRated ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-[#D1FAE5] border border-[#059669]/30 rounded-full flex items-center justify-center mx-auto mb-5 text-[#047857] shadow-sm">
              <CheckCircleIcon className="w-9 h-9" />
            </div>

            <span className="eyebrow block mb-1">Verified Review Recorded</span>
            <h1 className="font-heading font-black text-2xl sm:text-3xl text-[#0D1829] mb-2 tracking-tight">
              Thank You for Your Review!
            </h1>
            <p className="font-sans text-sm text-[#475569] mb-5 max-w-sm mx-auto">
              Your {booking.rating}/5 rating updates {booking.workerName || 'the artisan'}&apos;s public cooperative score and reinforces fair-wage excellence.
            </p>

            {booking.feedback && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 italic mb-6">
                &ldquo;{booking.feedback}&rdquo;
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => router.push('/customer/bookings')}
                className="btn-primary flex-1 py-3 px-5 text-xs uppercase tracking-wider font-heading font-bold"
              >
                Back to My Bookings
              </button>
              <Link
                href="/booking"
                className="btn-outline flex-1 py-3 px-5 text-xs uppercase tracking-wider text-center"
              >
                Book Another Service
              </Link>
            </div>
          </div>
        ) : !canRate ? (
          <div className="text-center py-6 space-y-4">
            <h1 className="font-heading font-black text-xl text-[#0D1829]">
              Service Not Completed Yet
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ratings unlock once your service job is marked completed by the artisan or dispatch tracker.
            </p>
            <Link
              href={`/job-tracking/${booking.id}`}
              className="btn-action inline-flex items-center justify-center px-5 py-2.5 text-xs uppercase tracking-wider"
            >
              Track Job Progress →
            </Link>
          </div>
        ) : (
          <div>
            <div className="text-center mb-8">
              <span className="eyebrow block mb-1">Quality Assurance</span>
              <h1 className="font-heading font-black text-2xl text-[#0D1829] tracking-tight">
                Rate Your Artisan Service
              </h1>
              <p className="text-xs text-slate-600 font-mono mt-1 font-semibold">
                {booking.id} • {booking.workerName || booking.serviceName}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium flex items-center gap-2"
              >
                <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Star Rating */}
              <div className="flex justify-center gap-2.5" role="group" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} out of 5 stars`}
                    aria-pressed={rating === star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 transition-transform hover:scale-115 focus:outline-none focus:ring-2 focus:ring-[#0E2150] rounded-lg"
                  >
                    <StarIcon
                      className={`w-9 h-9 ${
                        star <= (hoverRating || rating)
                          ? 'text-[#F59E0B] fill-[#F59E0B]'
                          : 'text-[#CBD5E1] fill-transparent'
                      } transition-colors`}
                    />
                  </button>
                ))}
              </div>

              <div className="text-center font-heading text-xs font-extrabold uppercase tracking-wider text-[#475569]">
                {RATING_LABELS[rating]}
              </div>

              <div>
                <label htmlFor="review-comment" className="label-style block mb-1.5">
                  Share Your Experience (Optional)
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Detail punctuality, cleanliness, craftsmanship, and courteousness..."
                  className="input-base w-full text-sm resize-none"
                />
              </div>

              <div className="p-4 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] text-xs text-[#475569] flex items-start gap-2.5">
                <ShieldCheckIcon className="w-4 h-4 text-[#059669] mt-0.5 shrink-0" />
                <span>
                  Ratings are authenticated against verified completed service jobs to prevent spam or artificial manipulation.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3.5 px-6 font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <LoaderIcon className="w-4 h-4 animate-spin" />
                ) : (
                  'Submit Verified Rating'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
