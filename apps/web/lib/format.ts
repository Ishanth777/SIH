import type { ServiceCategoryCode } from '../types/platform';

const CATEGORY_LABELS: Record<ServiceCategoryCode, string> = {
  ELECTRICIAN: 'Electrician',
  PLUMBER: 'Plumber',
  CLEANER: 'Home Cleaner',
  CAREGIVER: 'Elder & Patient Caregiver',
};

export function formatINR(
  amount: number,
  options?: { decimals?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const decimals = options?.decimals ?? 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function formatIndianNumber(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN').format(safeValue);
}

export function formatLakhs(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (safeAmount >= 10_000_000) {
    return `₹${(safeAmount / 10_000_000).toFixed(2)} Cr`;
  }
  return `₹${(safeAmount / 100_000).toFixed(2)}L`;
}

export function formatDate(value: string): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTime(value: string): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'NA';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatCategoryLabel(code: ServiceCategoryCode | string): string {
  if (code in CATEGORY_LABELS) {
    return CATEGORY_LABELS[code as ServiceCategoryCode];
  }
  return code;
}

export function formatRateUnit(unit: string): string {
  if (unit === 'per_hour') return 'hour';
  if (unit === 'per_job') return 'job';
  return unit.replace(/^per_/, '').replace(/_/g, ' ');
}
