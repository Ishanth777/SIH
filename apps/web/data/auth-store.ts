'use client';

import type { AuthSession, Role } from '../types/platform';
import { DEFAULT_FEDERATION_ID, DEFAULT_SOCIETY_ID } from './mock-data';

const AUTH_STORAGE_KEY = 'coop_auth_session_v1';
const AUTH_EVENT_NAME = 'coop_auth_updated';

export const DEFAULT_DEMO_SESSIONS: Record<Role, AuthSession> = {
  CUSTOMER: {
    userId: 'u-c-101',
    role: 'CUSTOMER',
    name: 'Anup Sharma',
    phone: '+91 98765 43210',
    subtitle: 'Bellandur, Bangalore',
    customerId: 'c-101',
    cooperativeId: DEFAULT_SOCIETY_ID,
    cooperativeName: 'Bangalore South Labour Cooperative Society',
    federationId: DEFAULT_FEDERATION_ID,
    dpdpaConsentAccepted: true,
    loggedInAt: '2026-09-03T09:00:00.000Z',
  },
  WORKER: {
    userId: 'u-w-101',
    role: 'WORKER',
    name: 'Karthik Raghavan',
    phone: '+91 98450 12345',
    subtitle: 'Electrician • Bangalore South Labour Cooperative Society',
    workerId: 'w-101',
    cooperativeId: DEFAULT_SOCIETY_ID,
    cooperativeName: 'Bangalore South Labour Cooperative Society',
    federationId: DEFAULT_FEDERATION_ID,
    dpdpaConsentAccepted: true,
    loggedInAt: '2026-09-03T09:00:00.000Z',
  },
  SOCIETY_ADMIN: {
    userId: 'u-s-01',
    role: 'SOCIETY_ADMIN',
    name: 'Bangalore South Operations',
    phone: '+91 80 2654 1100',
    subtitle: 'BLR/COOP/2023/8492',
    cooperativeId: DEFAULT_SOCIETY_ID,
    cooperativeName: 'Bangalore South Labour Cooperative Society',
    federationId: DEFAULT_FEDERATION_ID,
    dpdpaConsentAccepted: true,
    loggedInAt: '2026-09-03T09:00:00.000Z',
  },
  FEDERATION_ADMIN: {
    userId: 'u-f-01',
    role: 'FEDERATION_ADMIN',
    name: 'Karnataka Apex Federation',
    phone: '+91 80 2221 8800',
    subtitle: 'Karnataka Apex Cooperative Labour Federation',
    federationId: DEFAULT_FEDERATION_ID,
    dpdpaConsentAccepted: true,
    loggedInAt: '2026-09-03T09:00:00.000Z',
  },
  SUPER_ADMIN: {
    userId: 'u-a-01',
    role: 'SUPER_ADMIN',
    name: 'Platform Compliance Officer',
    phone: '+91 80 4000 1000',
    subtitle: 'Multi-Tenant RLS & Infra Audit',
    dpdpaConsentAccepted: true,
    loggedInAt: '2026-09-03T09:00:00.000Z',
  },
};

function isValidRole(value: unknown): value is Role {
  return (
    value === 'CUSTOMER' ||
    value === 'WORKER' ||
    value === 'SOCIETY_ADMIN' ||
    value === 'FEDERATION_ADMIN' ||
    value === 'SUPER_ADMIN'
  );
}

export function getSession(): AuthSession {
  if (typeof window === 'undefined') {
    return DEFAULT_DEMO_SESSIONS.CUSTOMER;
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_DEMO_SESSIONS.CUSTOMER;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) {
      const record = parsed as Partial<AuthSession>;
      if (isValidRole(record.role)) {
        const defaults = DEFAULT_DEMO_SESSIONS[record.role];
        return {
          ...defaults,
          ...record,
          role: record.role,
        };
      }
    }
  } catch {
    return DEFAULT_DEMO_SESSIONS.CUSTOMER;
  }

  return DEFAULT_DEMO_SESSIONS.CUSTOMER;
}

export function hasExplicitSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function setSession(
  input: Partial<AuthSession> & { role: Role }
): AuthSession {
  const defaults = DEFAULT_DEMO_SESSIONS[input.role];
  const nextSession: AuthSession = {
    ...defaults,
    ...input,
    role: input.role,
    loggedInAt: input.loggedInAt || new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
      if (nextSession.accessToken) {
        localStorage.setItem('accessToken', nextSession.accessToken);
      }
      if (nextSession.cooperativeId) {
        localStorage.setItem('cooperativeId', nextSession.cooperativeId);
      }
      window.dispatchEvent(new CustomEvent(AUTH_EVENT_NAME, { detail: nextSession }));
    } catch (err) {
      console.warn('Failed to persist auth session:', err);
    }
  }

  return nextSession;
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem('accessToken');
    window.dispatchEvent(new CustomEvent(AUTH_EVENT_NAME, { detail: null }));
  } catch (err) {
    console.warn('Failed to clear auth session:', err);
  }
}

export function subscribeAuth(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === AUTH_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(AUTH_EVENT_NAME, listener);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(AUTH_EVENT_NAME, listener);
    window.removeEventListener('storage', handleStorage);
  };
}
