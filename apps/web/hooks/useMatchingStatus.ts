'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { JobStatus, ServiceRequestResponse } from '../types/matching.types';
import { ApiClientError, apiGet } from '../lib/api';

const TERMINAL_OR_MATCHED_STATUSES: ReadonlySet<JobStatus> = new Set([
  'MATCHED',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
]);

export function useMatchingStatus(serviceRequestId: string | null) {
  const [request, setRequest] = useState<ServiceRequestResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(serviceRequestId));
  const [error, setError] = useState<string | null>(null);
  const [shouldPoll, setShouldPoll] = useState<boolean>(Boolean(serviceRequestId));
  const isMountedRef = useRef(true);

  const fetchStatus = useCallback(async () => {
    if (!serviceRequestId) {
      if (isMountedRef.current) {
        setRequest(null);
        setError(null);
        setLoading(false);
        setShouldPoll(false);
      }
      return;
    }

    try {
      const data = await apiGet<ServiceRequestResponse>(`/requests/${serviceRequestId}`);
      if (!isMountedRef.current) return;
      setRequest(data);
      setError(null);
      if (data.job?.status && TERMINAL_OR_MATCHED_STATUSES.has(data.job.status)) {
        setShouldPoll(false);
      }
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      if (err instanceof ApiClientError) {
        setError(err.message);
        if (err.statusCode === 401 || err.statusCode === 403 || err.statusCode === 404) {
          setShouldPoll(false);
        }
      } else {
        setError(err instanceof Error ? err.message : 'Error loading service request');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [serviceRequestId]);

  useEffect(() => {
    isMountedRef.current = true;
    if (!serviceRequestId) {
      setRequest(null);
      setError(null);
      setLoading(false);
      setShouldPoll(false);
      return () => {
        isMountedRef.current = false;
      };
    }

    setLoading(true);
    setShouldPoll(true);
    void fetchStatus();

    return () => {
      isMountedRef.current = false;
    };
  }, [serviceRequestId, fetchStatus]);

  useEffect(() => {
    if (!serviceRequestId || !shouldPoll) return;

    const interval = setInterval(() => {
      void fetchStatus();
    }, 3000);

    return () => clearInterval(interval);
  }, [serviceRequestId, shouldPoll, fetchStatus]);

  return { request, loading, error, refetch: fetchStatus };
}
