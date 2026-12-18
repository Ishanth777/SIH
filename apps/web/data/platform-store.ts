'use client';

import type {
  DisputeRecord,
  DisputeResolutionAction,
  DisputeStatus,
  DisputeType,
  ServiceCategoryCode,
  VerificationStatus,
  WelfareEnrollmentRecord,
  WorkerProfile,
} from '../types/platform';
import { getBookings } from './bookings-store';
import {
  DEFAULT_SOCIETY_ID,
  DISPUTES_DATA,
  INITIAL_WELFARE_ENROLLMENTS,
  WORKERS_DATA,
} from './mock-data';

const WORKERS_STORAGE_KEY = 'coop_platform_workers_v1';
const DISPUTES_STORAGE_KEY = 'coop_platform_disputes_v1';
const ENROLLMENTS_STORAGE_KEY = 'coop_welfare_enrollments_v1';
const PLATFORM_EVENT_NAME = 'coop_platform_updated';

export interface WorkersFilter {
  cooperativeId?: string;
  status?: VerificationStatus;
  category?: ServiceCategoryCode;
}

export interface DisputesFilter {
  cooperativeId?: string;
  status?: DisputeStatus;
}

export interface CreateDisputeInput {
  jobId: string;
  type?: DisputeType;
  customerId?: string;
  customerName: string;
  workerId?: string;
  workerName: string;
  serviceName: string;
  cooperativeId?: string;
  cooperativeName?: string;
  reason: string;
  amountInDispute?: number;
}

export interface PlatformLiveCounts {
  activeCustomerBookings: number;
  pendingCustomerPayments: number;
  pendingWorkerOffers: number;
  activeWorkerJobs: number;
  pendingKycWorkers: number;
  openDisputes: number;
}

function readStoredList<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as T[];
    }
    return fallback;
  } catch (err) {
    console.warn(`Failed to read ${key} from localStorage:`, err);
    return fallback;
  }
}

function writeStoredList<T>(key: string, items: T[], detail?: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(PLATFORM_EVENT_NAME, { detail }));
  } catch (err) {
    console.warn(`Failed to persist ${key} to localStorage:`, err);
  }
}

export function getWorkers(filter?: WorkersFilter): WorkerProfile[] {
  const workers = readStoredList<WorkerProfile>(WORKERS_STORAGE_KEY, WORKERS_DATA);
  if (!filter) return workers;

  return workers.filter((worker) => {
    if (filter.cooperativeId && worker.cooperativeId !== filter.cooperativeId) return false;
    if (filter.status && worker.verificationStatus !== filter.status) return false;
    if (filter.category && worker.categoryCode !== filter.category) return false;
    return true;
  });
}

export function getWorkerById(id: string): WorkerProfile | undefined {
  return readStoredList<WorkerProfile>(WORKERS_STORAGE_KEY, WORKERS_DATA).find(
    (worker) => worker.id === id
  );
}

export function verifyWorker(
  id: string,
  status: VerificationStatus,
  reason?: string
): WorkerProfile | null {
  const workers = readStoredList<WorkerProfile>(WORKERS_STORAGE_KEY, WORKERS_DATA);
  let updated: WorkerProfile | null = null;

  const next = workers.map((worker) => {
    if (worker.id === id) {
      updated = {
        ...worker,
        verificationStatus: status,
        rejectionReason: status === 'REJECTED' ? reason?.trim() || 'KYC verification declined' : undefined,
      };
      return updated;
    }
    return worker;
  });

  if (updated) {
    writeStoredList(WORKERS_STORAGE_KEY, next, updated);
  }
  return updated;
}

export function toggleWorkerAvailability(
  id: string,
  isAvailable?: boolean
): WorkerProfile | null {
  const workers = readStoredList<WorkerProfile>(WORKERS_STORAGE_KEY, WORKERS_DATA);
  let updated: WorkerProfile | null = null;

  const next = workers.map((worker) => {
    if (worker.id === id) {
      updated = {
        ...worker,
        isAvailable: isAvailable !== undefined ? isAvailable : !worker.isAvailable,
      };
      return updated;
    }
    return worker;
  });

  if (updated) {
    writeStoredList(WORKERS_STORAGE_KEY, next, updated);
  }
  return updated;
}

export function getDisputes(filter?: DisputesFilter): DisputeRecord[] {
  const disputes = readStoredList<DisputeRecord>(DISPUTES_STORAGE_KEY, DISPUTES_DATA);
  if (!filter) return disputes;

  return disputes.filter((dispute) => {
    if (filter.cooperativeId && dispute.cooperativeId !== filter.cooperativeId) return false;
    if (filter.status && dispute.status !== filter.status) return false;
    return true;
  });
}

export function addDispute(input: CreateDisputeInput): DisputeRecord {
  const disputes = readStoredList<DisputeRecord>(DISPUTES_STORAGE_KEY, DISPUTES_DATA);
  const newDispute: DisputeRecord = {
    id: `DISP-${Math.floor(200 + Math.random() * 799)}`,
    jobId: input.jobId,
    type: input.type || 'SERVICE_QUALITY',
    customerId: input.customerId,
    customerName: input.customerName,
    workerId: input.workerId,
    workerName: input.workerName,
    serviceName: input.serviceName,
    cooperativeId: input.cooperativeId || DEFAULT_SOCIETY_ID,
    cooperativeName: input.cooperativeName || 'Bangalore South Labour Cooperative Society',
    reason: input.reason.trim(),
    amountInDispute: input.amountInDispute || 0,
    status: 'OPEN',
    filedDate: new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date()),
  };

  const next = [newDispute, ...disputes];
  writeStoredList(DISPUTES_STORAGE_KEY, next, newDispute);
  return newDispute;
}

export function resolveDispute(
  id: string,
  action: DisputeResolutionAction,
  notes: string
): DisputeRecord | null {
  const disputes = readStoredList<DisputeRecord>(DISPUTES_STORAGE_KEY, DISPUTES_DATA);
  let updated: DisputeRecord | null = null;
  const nextStatus: DisputeStatus = action === 'ESCALATE' ? 'ESCALATED' : 'RESOLVED';

  const next = disputes.map((dispute) => {
    if (dispute.id === id) {
      updated = {
        ...dispute,
        status: nextStatus,
        resolutionAction: action,
        resolutionNotes: notes.trim(),
        resolvedAt: new Date().toISOString(),
      };
      return updated;
    }
    return dispute;
  });

  if (updated) {
    writeStoredList(DISPUTES_STORAGE_KEY, next, updated);
  }
  return updated;
}

export function getWorkerWelfareEnrollments(
  workerId: string
): WelfareEnrollmentRecord[] {
  const enrollments = readStoredList<WelfareEnrollmentRecord>(
    ENROLLMENTS_STORAGE_KEY,
    INITIAL_WELFARE_ENROLLMENTS
  );
  return enrollments.filter((entry) => entry.workerId === workerId);
}

export function enrollWelfareScheme(
  workerId: string,
  schemeId: string
): WelfareEnrollmentRecord {
  const enrollments = readStoredList<WelfareEnrollmentRecord>(
    ENROLLMENTS_STORAGE_KEY,
    INITIAL_WELFARE_ENROLLMENTS
  );
  const existing = enrollments.find(
    (entry) => entry.workerId === workerId && entry.schemeId === schemeId
  );
  if (existing) {
    return existing;
  }

  const created: WelfareEnrollmentRecord = {
    id: `enr-${workerId}-${schemeId}-${Date.now()}`,
    workerId,
    schemeId,
    status: 'ACTIVE',
    enrolledAt: new Date().toISOString(),
    certificateId: `${schemeId.toUpperCase()}-${workerId.toUpperCase()}-2026`,
  };

  const next = [...enrollments, created];
  writeStoredList(ENROLLMENTS_STORAGE_KEY, next, created);
  return created;
}

export function getLiveCounts(options?: {
  customerId?: string;
  cooperativeId?: string;
  workerId?: string;
}): PlatformLiveCounts {
  const customerId = options?.customerId || 'c-101';
  const cooperativeId = options?.cooperativeId || DEFAULT_SOCIETY_ID;
  const workerId = options?.workerId || 'w-101';

  const customerBookings = getBookings({ customerId });
  const activeCustomerBookings = customerBookings.filter(
    (b) =>
      b.status === 'PENDING' ||
      b.status === 'MATCHED' ||
      b.status === 'ACCEPTED' ||
      b.status === 'IN_PROGRESS'
  ).length;
  const pendingCustomerPayments = customerBookings.filter(
    (b) => b.status === 'COMPLETED' && !b.isPaid
  ).length;

  const allBookings = getBookings({ cooperativeId });
  const pendingWorkerOffers = allBookings.filter((b) => b.status === 'PENDING').length;
  const activeWorkerJobs = allBookings.filter(
    (b) =>
      b.workerId === workerId &&
      (b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS')
  ).length;

  const pendingKycWorkers = getWorkers().filter(
    (w) => w.verificationStatus === 'PENDING' || w.verificationStatus === 'UNDER_REVIEW'
  ).length;

  const openDisputes = getDisputes({ cooperativeId }).filter(
    (d) => d.status === 'OPEN' || d.status === 'UNDER_REVIEW' || d.status === 'ESCALATED'
  ).length;

  return {
    activeCustomerBookings,
    pendingCustomerPayments,
    pendingWorkerOffers,
    activeWorkerJobs,
    pendingKycWorkers,
    openDisputes,
  };
}

export function subscribePlatform(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === WORKERS_STORAGE_KEY ||
      event.key === DISPUTES_STORAGE_KEY ||
      event.key === ENROLLMENTS_STORAGE_KEY
    ) {
      listener();
    }
  };

  window.addEventListener(PLATFORM_EVENT_NAME, listener);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(PLATFORM_EVENT_NAME, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function resetPlatformStore(): void {
  writeStoredList(WORKERS_STORAGE_KEY, WORKERS_DATA);
  writeStoredList(DISPUTES_STORAGE_KEY, DISPUTES_DATA);
  writeStoredList(ENROLLMENTS_STORAGE_KEY, INITIAL_WELFARE_ENROLLMENTS);
}
