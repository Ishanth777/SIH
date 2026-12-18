'use client';

import type {
  BookingRecord,
  JobStatus,
  PaymentMethod,
  RequestType,
  ServiceCategoryCode,
} from '../types/platform';
import { formatCategoryLabel } from '../lib/format';
import { BOOKINGS_DATA, DEFAULT_SOCIETY_ID } from './mock-data';

const BOOKINGS_STORAGE_KEY = 'coop_user_bookings_v2';
const BOOKINGS_EVENT_NAME = 'coop_bookings_updated';

export interface BookingsFilter {
  customerId?: string;
  workerId?: string;
  cooperativeId?: string;
  status?: JobStatus;
}

export interface AddBookingInput {
  id?: string;
  requestId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  workerId?: string;
  workerName?: string;
  serviceId?: string;
  serviceName: string;
  category: ServiceCategoryCode;
  categoryLabel?: string;
  cooperativeId?: string;
  cooperativeName?: string;
  status?: JobStatus;
  urgency?: RequestType;
  address: string;
  latitude?: number;
  longitude?: number;
  scheduledDate?: string;
  scheduledTime?: string;
  estimatedHours?: number;
  amount: number;
  isPaid?: boolean;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdAt?: string;
}

export interface PaymentMutationResult {
  booking: BookingRecord | null;
  errorCode?: 'JOB_NOT_FOUND' | 'JOB_NOT_PAYABLE' | 'PAYMENT_ALREADY_PROCESSED';
}

export interface RatingMutationResult {
  booking: BookingRecord | null;
  errorCode?: 'JOB_NOT_FOUND' | 'JOB_NOT_COMPLETABLE' | 'VALIDATION_ERROR';
}

function readAllBookings(): BookingRecord[] {
  if (typeof window === 'undefined') {
    return BOOKINGS_DATA;
  }

  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(BOOKINGS_DATA));
      return BOOKINGS_DATA;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as BookingRecord[];
    }
    return BOOKINGS_DATA;
  } catch (err) {
    console.warn('Failed to load bookings from localStorage:', err);
    return BOOKINGS_DATA;
  }
}

function writeAllBookings(bookings: BookingRecord[], detail?: BookingRecord): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    window.dispatchEvent(new CustomEvent(BOOKINGS_EVENT_NAME, { detail }));
  } catch (err) {
    console.warn('Failed to persist bookings to localStorage:', err);
  }
}

export function getBookings(filter?: BookingsFilter): BookingRecord[] {
  const all = readAllBookings();
  if (!filter) return all;

  return all.filter((booking) => {
    if (filter.customerId && booking.customerId !== filter.customerId) return false;
    if (filter.workerId && booking.workerId !== filter.workerId) return false;
    if (filter.cooperativeId && booking.cooperativeId !== filter.cooperativeId) return false;
    if (filter.status && booking.status !== filter.status) return false;
    return true;
  });
}

export function getBookingById(id: string): BookingRecord | undefined {
  const target = id.trim().toLowerCase();
  if (!target) return undefined;
  return readAllBookings().find((booking) => booking.id.toLowerCase() === target);
}

export function addBooking(input: AddBookingInput): BookingRecord {
  const current = readAllBookings();
  let nextId = input.id;
  if (!nextId) {
    do {
      nextId = `JOB-${Math.floor(10000 + Math.random() * 89999)}`;
    } while (current.some((b) => b.id === nextId));
  }

  const amount = Math.max(0, Number(input.amount) || 0);
  const urgency: RequestType = input.urgency || 'EMERGENCY';
  const status: JobStatus = input.status || 'PENDING';
  const isPaid = Boolean(input.isPaid);

  const newBooking: BookingRecord = {
    id: nextId,
    requestId: input.requestId || `req-${nextId.toLowerCase()}`,
    customerId: input.customerId || 'c-101',
    customerName: input.customerName || 'Anup Sharma',
    customerPhone: input.customerPhone || '+91 98765 43210',
    workerId: input.workerId,
    workerName: input.workerName,
    serviceId: input.serviceId || 'c1111111-1111-1111-1111-111111111111',
    serviceName: input.serviceName,
    category: input.category,
    categoryLabel: input.categoryLabel || formatCategoryLabel(input.category),
    cooperativeId: input.cooperativeId || DEFAULT_SOCIETY_ID,
    cooperativeName: input.cooperativeName || 'Bangalore South Labour Cooperative Society',
    status,
    urgency,
    address: input.address || 'Flat 402, Green Glen Layout, Bellandur, Bangalore 560103',
    latitude: input.latitude,
    longitude: input.longitude,
    scheduledDate:
      input.scheduledDate ||
      new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    scheduledTime:
      input.scheduledTime || (urgency === 'EMERGENCY' ? 'Immediate (15m)' : '10:00 AM'),
    estimatedHours: input.estimatedHours || 2,
    amount,
    platformFee: 0,
    welfareReserveAmount: Number((amount * 0.01).toFixed(2)),
    isPaid,
    paymentStatus: isPaid ? 'COMPLETED' : 'PENDING',
    paymentMethod: input.paymentMethod || 'UPI',
    notes: input.notes,
    createdAt: input.createdAt || new Date().toISOString(),
  };

  const updated = [newBooking, ...current];
  writeAllBookings(updated, newBooking);
  return newBooking;
}

export function acceptJobOffer(
  id: string,
  workerId: string,
  workerName: string
): BookingRecord | null {
  const current = readAllBookings();
  let updatedBooking: BookingRecord | null = null;

  const next = current.map((booking) => {
    if (booking.id.toLowerCase() === id.toLowerCase()) {
      updatedBooking = {
        ...booking,
        workerId,
        workerName,
        status: 'ACCEPTED',
      };
      return updatedBooking;
    }
    return booking;
  });

  if (updatedBooking) {
    writeAllBookings(next, updatedBooking);
  }
  return updatedBooking;
}

export function rejectJobOffer(id: string): BookingRecord | null {
  const current = readAllBookings();
  let updatedBooking: BookingRecord | null = null;

  const next = current.map((booking) => {
    if (booking.id.toLowerCase() === id.toLowerCase()) {
      updatedBooking = {
        ...booking,
        workerId: undefined,
        workerName: undefined,
        status: 'PENDING',
      };
      return updatedBooking;
    }
    return booking;
  });

  if (updatedBooking) {
    writeAllBookings(next, updatedBooking);
  }
  return updatedBooking;
}

export function updateBookingStatus(
  id: string,
  status: JobStatus
): BookingRecord | null {
  const current = readAllBookings();
  let updatedBooking: BookingRecord | null = null;

  const next = current.map((booking) => {
    if (booking.id.toLowerCase() === id.toLowerCase()) {
      updatedBooking = { ...booking, status };
      return updatedBooking;
    }
    return booking;
  });

  if (updatedBooking) {
    writeAllBookings(next, updatedBooking);
  }
  return updatedBooking;
}

export function markBookingPaid(
  id: string,
  details?: { paymentMethod?: PaymentMethod; paymentId?: string }
): PaymentMutationResult {
  const current = readAllBookings();
  const target = current.find((b) => b.id.toLowerCase() === id.toLowerCase());

  if (!target) {
    return { booking: null, errorCode: 'JOB_NOT_FOUND' };
  }

  // Rule TS6: a job must not be payable until marked completed
  if (target.status !== 'COMPLETED') {
    return { booking: null, errorCode: 'JOB_NOT_PAYABLE' };
  }

  // Rule A5: idempotent payment keyed on jobId
  if (target.isPaid || target.paymentStatus === 'COMPLETED') {
    return { booking: target, errorCode: 'PAYMENT_ALREADY_PROCESSED' };
  }

  let updatedBooking: BookingRecord | null = null;
  const next = current.map((booking) => {
    if (booking.id.toLowerCase() === id.toLowerCase()) {
      updatedBooking = {
        ...booking,
        isPaid: true,
        paymentStatus: 'COMPLETED',
        paymentMethod: details?.paymentMethod || booking.paymentMethod || 'UPI',
        paymentId: details?.paymentId || `pay_${booking.id.toLowerCase()}_${Date.now()}`,
        paidAt: new Date().toISOString(),
      };
      return updatedBooking;
    }
    return booking;
  });

  if (updatedBooking) {
    writeAllBookings(next, updatedBooking);
  }
  return { booking: updatedBooking };
}

export function rateBooking(
  id: string,
  rating: number,
  comment?: string
): RatingMutationResult {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { booking: null, errorCode: 'VALIDATION_ERROR' };
  }

  const current = readAllBookings();
  const target = current.find((b) => b.id.toLowerCase() === id.toLowerCase());

  if (!target) {
    return { booking: null, errorCode: 'JOB_NOT_FOUND' };
  }

  if (target.status !== 'COMPLETED') {
    return { booking: null, errorCode: 'JOB_NOT_COMPLETABLE' };
  }

  let updatedBooking: BookingRecord | null = null;
  const trimmedComment = comment?.trim();
  const next = current.map((booking) => {
    if (booking.id.toLowerCase() === id.toLowerCase()) {
      updatedBooking = {
        ...booking,
        rating,
        feedback: trimmedComment || booking.feedback,
        ratedAt: new Date().toISOString(),
      };
      return updatedBooking;
    }
    return booking;
  });

  if (updatedBooking) {
    writeAllBookings(next, updatedBooking);
  }
  return { booking: updatedBooking };
}

export function subscribeBookings(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === BOOKINGS_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(BOOKINGS_EVENT_NAME, listener);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(BOOKINGS_EVENT_NAME, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function resetBookingsStore(): void {
  writeAllBookings(BOOKINGS_DATA);
}
