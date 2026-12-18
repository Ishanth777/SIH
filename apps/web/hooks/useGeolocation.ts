'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface GeoLocationState {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  loading: boolean;
  error: string | null;
}

export function useGeolocation(
  defaultLat: number = 12.9716,
  defaultLng: number = 77.5946
): GeoLocationState & { refreshLocation: () => void } {
  const isMountedRef = useRef(true);
  const [state, setState] = useState<GeoLocationState>({
    latitude: defaultLat,
    longitude: defaultLng,
    accuracy: null,
    loading: true,
    error: null,
  });

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      if (isMountedRef.current) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: 'Geolocation is not supported by your browser',
        }));
      }
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!isMountedRef.current) return;
        setState({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          loading: false,
          error: null,
        });
      },
      (err) => {
        if (!isMountedRef.current) return;
        setState((prev) => ({
          ...prev,
          latitude: defaultLat,
          longitude: defaultLng,
          loading: false,
          error: err.message || 'Location permission denied',
        }));
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }, [defaultLat, defaultLng]);

  useEffect(() => {
    isMountedRef.current = true;
    requestLocation();
    return () => {
      isMountedRef.current = false;
    };
  }, [requestLocation]);

  return { ...state, refreshLocation: requestLocation };
}
