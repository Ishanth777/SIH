'use client';

import React, { Suspense, useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PinDropMap } from '@/components/booking/PinDropMap';
import { ServiceCatalogGrid } from '@/components/booking/ServiceCatalogGrid';
import type {
  ServiceCatalogItem,
  RequestType,
  ServiceRequestResponse,
} from '@/types/matching.types';
import {
  ShieldCheckIcon,
  ClockIcon,
  MapPinIcon,
  LoaderIcon,
  ZapIcon,
  AlertCircleIcon,
} from '@/components/icons';
import { addBooking } from '@/data/bookings-store';
import { getSession } from '@/data/auth-store';
import {
  SERVICE_CATALOG_ITEMS,
  DEFAULT_SOCIETY_ID,
  resolveCooperativeUuid,
} from '@/data/mock-data';
import { apiGet, apiPost, ApiClientError, isValidUuid } from '@/lib/api';
import { formatINR } from '@/lib/format';

function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function formatScheduledDateTime(isoInput: string): {
  scheduledDate: string;
  scheduledTime: string;
} {
  const parsed = new Date(isoInput);
  if (Number.isNaN(parsed.getTime())) {
    return {
      scheduledDate: new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
      scheduledTime: '10:00 AM',
    };
  }
  return {
    scheduledDate: new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(parsed),
    scheduledTime: new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed),
  };
}

function BookingFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category')?.toUpperCase() || null;
  const urgencyParam = searchParams.get('urgency')?.toUpperCase() || null;

  const [catalog, setCatalog] = useState<ServiceCatalogItem[]>(SERVICE_CATALOG_ITEMS);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(() => {
    if (categoryParam) {
      const matched = SERVICE_CATALOG_ITEMS.find((c) => c.category === categoryParam);
      if (matched) return matched.id;
    }
    return SERVICE_CATALOG_ITEMS[0].id;
  });

  const [requestType, setRequestType] = useState<RequestType>(() =>
    urgencyParam === 'SCHEDULED' ? 'SCHEDULED' : 'EMERGENCY'
  );
  const [scheduledAt, setScheduledAt] = useState<string>('');
  const [estimatedHoursInput, setEstimatedHoursInput] = useState<string>('2');
  const [description, setDescription] = useState<string>('');
  const [address, setAddress] = useState<string>(
    'Flat 402, Green Glen Layout, Bellandur, Bangalore 560103'
  );
  const [latitude, setLatitude] = useState<number>(12.9279);
  const [longitude, setLongitude] = useState<number>(77.6762);

  const [submitting, setSubmitting] = useState(false);
  const [fetchingCatalog, setFetchingCatalog] = useState(true);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (categoryParam) {
      const matched = catalog.find((c) => c.category === categoryParam);
      if (matched) {
        setSelectedCatalogId(matched.id);
      }
    }
  }, [categoryParam, catalog]);

  useEffect(() => {
    if (urgencyParam === 'SCHEDULED' || urgencyParam === 'EMERGENCY') {
      setRequestType(urgencyParam);
    }
  }, [urgencyParam]);

  useEffect(() => {
    let isMounted = true;
    async function loadCatalog() {
      setFetchingCatalog(true);
      try {
        const data = await apiGet<ServiceCatalogItem[]>('/services-catalog', {
          skipAuth: true,
        });
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0) {
          setCatalog(data);
          const matchedFromParam = categoryParam
            ? data.find((item) => item.category === categoryParam)
            : undefined;
          setSelectedCatalogId((prevId) => {
            if (matchedFromParam) return matchedFromParam.id;
            const stillExists = data.some((item) => item.id === prevId);
            return stillExists ? prevId : data[0].id;
          });
          setCatalogNotice(null);
        }
      } catch {
        if (!isMounted) return;
        setCatalog(SERVICE_CATALOG_ITEMS);
        setCatalogNotice(
          'Showing verified cooperative guild catalog (offline preview mode).'
        );
      } finally {
        if (isMounted) {
          setFetchingCatalog(false);
        }
      }
    }
    void loadCatalog();
    return () => {
      isMounted = false;
    };
  }, [categoryParam]);

  const parsedHours = useMemo(() => {
    const num = Number(estimatedHoursInput);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 2) / 2;
  }, [estimatedHoursInput]);

  const selectedService =
    catalog.find((c) => c.id === selectedCatalogId) || catalog[0];

  const [minDateTime, setMinDateTime] = useState<string>('');

  useEffect(() => {
    setMinDateTime(getCurrentLocalDateTimeInput());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedService) {
      setError('Please select a service trade category.');
      return;
    }

    if (!Number.isFinite(parsedHours) || parsedHours < 1 || parsedHours > 12) {
      setError('Estimated duration must be between 1 and 12 hours.');
      return;
    }

    const trimmedAddress = address.trim();
    if (trimmedAddress.length < 5) {
      setError('Please enter a complete service street address (at least 5 characters).');
      return;
    }

    let scheduledDate: string | undefined;
    let scheduledTime: string | undefined;

    if (requestType === 'SCHEDULED') {
      if (!scheduledAt) {
        setError('Please pick a scheduled date and time.');
        return;
      }
      const chosenTimeMs = new Date(scheduledAt).getTime();
      if (Number.isNaN(chosenTimeMs) || chosenTimeMs < Date.now() - 60_000) {
        setError('Scheduled date and time must be in the future.');
        return;
      }
      const formatted = formatScheduledDateTime(scheduledAt);
      scheduledDate = formatted.scheduledDate;
      scheduledTime = formatted.scheduledTime;
    }

    setSubmitting(true);

    const session = getSession();
    const cooperativeId = session.cooperativeId || DEFAULT_SOCIETY_ID;
    const cooperativeName =
      session.cooperativeName || 'Bangalore South Labour Cooperative Society';
    const computedAmount = Math.round((selectedService.baseRateMin || 250) * parsedHours);

    let apiRequestId: string | undefined;
    let apiJobId: string | undefined;

    if (isValidUuid(selectedService.id)) {
      try {
        const created = await apiPost<ServiceRequestResponse>('/requests', {
          cooperativeId: resolveCooperativeUuid(cooperativeId),
          serviceCatalogId: selectedService.id,
          type: requestType,
          description: description.trim() || undefined,
          address: trimmedAddress,
          latitude,
          longitude,
          scheduledAt:
            requestType === 'SCHEDULED' && scheduledAt
              ? new Date(scheduledAt).toISOString()
              : undefined,
          estimatedHours: parsedHours,
        });
        apiRequestId = created.id;
        apiJobId = created.job?.id;
      } catch (err: unknown) {
        if (err instanceof ApiClientError && (err.statusCode === 400 || err.statusCode === 422)) {
          setError(err.message);
          setSubmitting(false);
          return;
        }
        // Offline / unauthenticated demo session proceeds cleanly via local booking store
      }
    }

    const newBooking = addBooking({
      id: apiJobId && !isValidUuid(apiJobId) ? apiJobId : undefined,
      requestId: apiRequestId,
      customerId: session.customerId || 'c-101',
      customerName: session.name,
      customerPhone: session.phone,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      category: selectedService.category,
      cooperativeId,
      cooperativeName,
      status: 'PENDING',
      urgency: requestType,
      address: trimmedAddress,
      latitude,
      longitude,
      scheduledDate,
      scheduledTime,
      estimatedHours: parsedHours,
      amount: computedAmount,
      notes: description.trim() || undefined,
    });

    router.push(`/request/${newBooking.id}/matching`);
  };

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-[#081435] via-[#0E2150] to-[#0E2150] text-white py-14 md:py-16 px-6 border-b border-[#1A3470] relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#1A3470_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />

        <div className="max-w-[1200px] mx-auto relative z-10">
          <div className="max-w-3xl">
            <span className="eyebrow inline-block mb-3 px-3 py-1 rounded-full bg-[#D1FAE5]/10 border border-[#059669]/30 text-[#34D399]">
              Verified Cooperative Guild Network
            </span>
            <h1 className="font-heading font-black text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-[1.1] mb-4">
              Book Verified Artisans at Transparent Fair-Wage Rates.
            </h1>
            <p className="text-slate-200 text-base sm:text-lg font-sans leading-relaxed mb-8 max-w-2xl">
              Deterministic PostGIS geo-matching pairs you directly with licensed cooperative workers nearby. Zero customer platform fees. 100% direct livelihood support.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-200 font-heading font-bold pt-3 border-t border-white/10">
              <span>PostGIS ST_DWithin Dispatch</span>
              <span>100% KYC Verified Guilds</span>
              <span>0% Platform Commission</span>
              <span>RLS Tenant Isolated</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Booking Form */}
      <div className="max-w-[1200px] mx-auto px-6 py-12 md:py-16">
        {catalogNotice && (
          <div className="mb-6 p-3.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-medium">
            {catalogNotice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-[12px] text-sm font-medium flex items-center gap-3"
          >
            <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-8">
            {/* Step 1: Select Service */}
            <div className="card-base">
              <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-5">
                <div>
                  <span className="eyebrow">Step 01</span>
                  <h2 className="font-heading font-extrabold text-lg text-[#0D1829]">
                    Select Trade Category
                  </h2>
                </div>
                <span className="label-style">Fair Wage Guaranteed</span>
              </div>

              <ServiceCatalogGrid
                catalog={catalog}
                selectedId={selectedCatalogId}
                onSelect={setSelectedCatalogId}
                loading={fetchingCatalog}
              />
            </div>

            {/* Step 2: Schedule & Urgency */}
            <div className="card-base">
              <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-5">
                <div>
                  <span className="eyebrow">Step 02</span>
                  <h2 className="font-heading font-extrabold text-lg text-[#0D1829]">
                    Urgency &amp; Timing
                  </h2>
                </div>
                <span className="label-style">Instant / Scheduled</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                <button
                  type="button"
                  aria-pressed={requestType === 'EMERGENCY'}
                  onClick={() => setRequestType('EMERGENCY')}
                  className={`py-3 px-4 rounded-[10px] font-heading font-bold text-sm transition-all duration-180 flex items-center justify-center gap-2 border ${
                    requestType === 'EMERGENCY'
                      ? 'btn-action border-transparent'
                      : 'btn-outline'
                  }`}
                >
                  <ZapIcon className="w-4 h-4" /> Immediate Dispatch
                </button>

                <button
                  type="button"
                  aria-pressed={requestType === 'SCHEDULED'}
                  onClick={() => setRequestType('SCHEDULED')}
                  className={`py-3 px-4 rounded-[10px] font-heading font-bold text-sm transition-all duration-180 flex items-center justify-center gap-2 border ${
                    requestType === 'SCHEDULED'
                      ? 'btn-primary border-transparent'
                      : 'btn-outline'
                  }`}
                >
                  <ClockIcon className="w-4 h-4" /> Schedule for Later
                </button>
              </div>

              {requestType === 'SCHEDULED' && (
                <div className="mb-5">
                  <label htmlFor="scheduled-at" className="label-style block mb-1.5">
                    Scheduled Date &amp; Time
                  </label>
                  <input
                    id="scheduled-at"
                    type="datetime-local"
                    min={minDateTime}
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="input-base w-full text-sm font-medium"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                <div>
                  <label htmlFor="estimated-hours" className="label-style block mb-1.5">
                    Estimated Duration (1–12 hrs)
                  </label>
                  <div className="relative">
                    <input
                      id="estimated-hours"
                      type="number"
                      min={1}
                      max={12}
                      step={1}
                      required
                      value={estimatedHoursInput}
                      onChange={(e) => setEstimatedHoursInput(e.target.value)}
                      className="input-base w-full text-sm font-medium pl-10 pr-16"
                    />
                    <ClockIcon className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                    <span className="absolute right-3 top-3 text-xs text-slate-600 font-bold">
                      hours
                    </span>
                  </div>
                </div>

                <div>
                  <span className="label-style block mb-1.5">Rate Band</span>
                  <div className="input-base w-full text-sm text-[#475569] bg-[#F1F5F9] font-bold flex items-center justify-between">
                    <span>Base Band:</span>
                    <span className="text-[#047857]">
                      {selectedService
                        ? `${formatINR(selectedService.baseRateMin)} – ${formatINR(
                            selectedService.baseRateMax
                          )}/hr`
                        : '₹250/hr'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="job-notes" className="label-style block mb-1.5">
                  Job Instructions / Notes (Optional)
                </label>
                <textarea
                  id="job-notes"
                  rows={3}
                  maxLength={500}
                  placeholder="Describe the issue, required tools, or building gate instructions..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-base w-full text-sm resize-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Location Map & Confirmation */}
          <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-24">
            <div className="card-base">
              <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-5">
                <div>
                  <span className="eyebrow">Step 03</span>
                  <h2 className="font-heading font-extrabold text-lg text-[#0D1829]">
                    Job Location
                  </h2>
                </div>
                <span className="label-style">PostGIS Point</span>
              </div>

              <div className="mb-4 rounded-[12px] overflow-hidden border border-[#E2E8F0] p-2 bg-white">
                <PinDropMap
                  initialLat={latitude}
                  initialLng={longitude}
                  onLocationSelect={(lat, lng, addr) => {
                    setLatitude(lat);
                    setLongitude(lng);
                    if (addr) setAddress(addr);
                  }}
                />
              </div>

              <div className="mb-5">
                <label htmlFor="service-address" className="label-style block mb-1.5">
                  Service Street Address
                </label>
                <div className="relative">
                  <input
                    id="service-address"
                    type="text"
                    required
                    minLength={5}
                    placeholder="House/Apt #, Street, Landmark"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="input-base w-full text-sm font-medium pl-9"
                  />
                  <MapPinIcon className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                </div>
              </div>

              {selectedService && (
                <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] mb-6 space-y-2">
                  <div className="flex justify-between items-center text-sm font-heading font-bold text-[#0D1829]">
                    <span>Estimated Fair-Wage Payout:</span>
                    <span className="text-[#047857] font-black text-base">
                      {parsedHours >= 1
                        ? `${formatINR(selectedService.baseRateMin * parsedHours)} – ${formatINR(
                            selectedService.baseRateMax * parsedHours
                          )}`
                        : 'Enter 1–12 hours'}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] font-sans">
                    ₹0 customer platform fee. 100% of this wage goes directly to the artisan upon completion (1% society welfare reserve funded separately).
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-action w-full py-3.5 px-6 font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderIcon className="w-4 h-4 animate-spin" /> Finding Cooperative Artisans...
                  </>
                ) : (
                  'Confirm Booking & Match Workers'
                )}
              </button>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-600 font-bold">
                <ShieldCheckIcon className="w-4 h-4 text-[#059669]" />
                <span>Protected by Cooperative Livelihood Guarantee</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-6 py-16 space-y-6">
          <div className="h-44 rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-96 rounded-2xl bg-slate-100 animate-pulse" />
        </div>
      }
    >
      <BookingFormContent />
    </Suspense>
  );
}
