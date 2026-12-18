import type { ApiErrorResponse } from '../types/platform';

const DEFAULT_API_URL = 'http://localhost:3000/api';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly correlationId?: string;

  constructor(payload: ApiErrorResponse) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.statusCode = payload.statusCode;
    this.errorCode = payload.errorCode;
    this.correlationId = payload.correlationId;
  }
}

export function normalizeApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).trim().replace(/\/+$/, '');
  if (!raw) return DEFAULT_API_URL;
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

export function buildApiUrl(endpoint: string): string {
  const base = normalizeApiBaseUrl();
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
}

export function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

function getBrowserAccessToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const directToken = localStorage.getItem('accessToken');
    if (directToken) return directToken;
    const sessionRaw = localStorage.getItem('coop_auth_session_v1');
    if (!sessionRaw) return undefined;
    const parsed: unknown = JSON.parse(sessionRaw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'accessToken' in parsed &&
      typeof (parsed as { accessToken?: unknown }).accessToken === 'string'
    ) {
      return (parsed as { accessToken: string }).accessToken;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function extractApiError(
  statusCode: number,
  payload: unknown,
  correlationId: string
): ApiErrorResponse {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    const rawMsg = record.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.map((item) => String(item)).join(', ')
      : typeof rawMsg === 'string' && rawMsg.trim()
      ? rawMsg
      : `Request failed with status ${statusCode}`;
    const errorCode =
      typeof record.errorCode === 'string' && record.errorCode.trim()
        ? record.errorCode
        : statusCode === 401
        ? 'UNAUTHORIZED'
        : statusCode === 403
        ? 'FORBIDDEN'
        : statusCode === 404
        ? 'NOT_FOUND'
        : 'INTERNAL_ERROR';

    return { statusCode, message, errorCode, correlationId };
  }

  return {
    statusCode,
    message: `Request failed with status ${statusCode}`,
    errorCode: statusCode === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
    correlationId,
  };
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const correlationId = generateCorrelationId();
  const token = options.skipAuth ? undefined : options.token ?? getBrowserAccessToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Correlation-Id': correlationId,
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(buildApiUrl(endpoint), {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const parsedBody: unknown = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

    if (!response.ok) {
      throw new ApiClientError(extractApiError(response.status, parsedBody, correlationId));
    }

    return parsedBody as T;
  } catch (err: unknown) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    const message =
      err instanceof Error ? err.message : 'Unable to reach Cooperative Marketplace API';
    throw new ApiClientError({
      statusCode: 0,
      message,
      errorCode: 'NETWORK_ERROR',
      correlationId,
    });
  }
}

export function apiGet<T>(
  endpoint: string,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, method: 'GET' });
}

export function apiPost<T>(
  endpoint: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, method: 'POST', body });
}

export function apiPatch<T>(
  endpoint: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, method: 'PATCH', body });
}

export function apiDelete<T>(
  endpoint: string,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, method: 'DELETE' });
}
