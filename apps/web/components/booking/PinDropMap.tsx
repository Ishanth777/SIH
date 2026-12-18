'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import 'leaflet/dist/leaflet.css';
import type * as LeafletNamespace from 'leaflet';
import { useGeolocation } from '../../hooks/useGeolocation';
import { MapPinIcon, LoaderIcon, AlertCircleIcon } from '../icons';

interface PinDropMapProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect: (lat: number, lng: number, address?: string) => void;
}

type LeafletModule = typeof LeafletNamespace;

const PIN_MARKER_HTML = `
  <div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#0E2150;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(14,33,80,0.35);">
    <div style="width:10px;height:10px;border-radius:9999px;background:#10B981;"></div>
  </div>
`;

export const PinDropMap: React.FC<PinDropMapProps> = ({
  initialLat = 12.9716,
  initialLng = 77.5946,
  onLocationSelect,
}) => {
  const geo = useGeolocation(initialLat, initialLng);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [addressLoading, setAddressLoading] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string>('');
  const [geoWarning, setGeoWarning] = useState<string | null>(null);

  const userInteractedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAddressLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal,
        }
      );
      if (!res.ok) {
        throw new Error(`Reverse geocoding failed (${res.status})`);
      }
      const data: unknown = await res.json();
      const displayName =
        typeof data === 'object' &&
        data !== null &&
        'display_name' in data &&
        typeof (data as { display_name?: unknown }).display_name === 'string'
          ? (data as { display_name: string }).display_name
          : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

      if (!controller.signal.aborted) {
        setResolvedAddress(displayName);
        onLocationSelectRef.current(lat, lng, displayName);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const fallback = `Pinned Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
      if (!controller.signal.aborted) {
        setResolvedAddress(fallback);
        onLocationSelectRef.current(lat, lng, fallback);
      }
    } finally {
      if (!controller.signal.aborted) {
        setAddressLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (geo.loading) return;

    if (geo.error) {
      setGeoWarning(
        `Browser location unavailable (${geo.error}). Drag the map pin or click anywhere to set your service address.`
      );
      if (!userInteractedRef.current) {
        setCoords({ lat: initialLat, lng: initialLng });
        onLocationSelectRef.current(initialLat, initialLng);
      }
      return;
    }

    setGeoWarning(null);
    if (!userInteractedRef.current) {
      setCoords({ lat: geo.latitude, lng: geo.longitude });
      void reverseGeocode(geo.latitude, geo.longitude);
    }
  }, [geo.loading, geo.error, geo.latitude, geo.longitude, initialLat, initialLng, reverseGeocode]);

  const handleRecenter = () => {
    userInteractedRef.current = false;
    setGeoWarning(null);
    geo.refreshLocation();
  };

  const handlePinChange = useCallback(
    (lat: number, lng: number) => {
      userInteractedRef.current = true;
      setCoords({ lat, lng });
      void reverseGeocode(lat, lng);
    },
    [reverseGeocode]
  );

  return (
    <div className="space-y-3">
      <div className="relative w-full h-72 rounded-xl overflow-hidden border border-slate-200 shadow-inner">
        <LeafletMapContainer coords={coords} onPinChange={handlePinChange} />

        <button
          type="button"
          onClick={handleRecenter}
          disabled={geo.loading}
          className="absolute bottom-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#0E2150] border border-slate-200 shadow-sm text-xs font-bold transition disabled:opacity-60"
          title="Use current GPS coordinates"
        >
          {geo.loading ? (
            <LoaderIcon className="w-3.5 h-3.5 animate-spin text-[#059669]" />
          ) : (
            <MapPinIcon className="w-3.5 h-3.5 text-[#059669]" />
          )}
          <span>Use My Location</span>
        </button>
      </div>

      {geoWarning && (
        <div
          role="status"
          className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2"
        >
          <AlertCircleIcon className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{geoWarning}</span>
        </div>
      )}

      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
          <span className="font-semibold">Pinned Coordinates (PostGIS Point)</span>
          {addressLoading && (
            <span className="text-[#0E2150] font-semibold animate-pulse">
              Resolving address...
            </span>
          )}
        </div>
        <p className="font-medium text-slate-800 truncate">
          {resolvedAddress || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`}
        </p>
        <div className="mt-1 flex gap-3 text-xs text-slate-600">
          <span>
            Lat: <strong className="text-slate-800">{coords.lat.toFixed(6)}</strong>
          </span>
          <span>
            Lng: <strong className="text-slate-800">{coords.lng.toFixed(6)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

interface LeafletMapContainerProps {
  coords: { lat: number; lng: number };
  onPinChange: (lat: number, lng: number) => void;
}

const LeafletMapContainer: React.FC<LeafletMapContainerProps> = ({ coords, onPinChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNamespace.Map | null>(null);
  const markerRef = useRef<LeafletNamespace.Marker | null>(null);
  const initialCoordsRef = useRef(coords);
  const onPinChangeRef = useRef(onPinChange);

  useEffect(() => {
    onPinChangeRef.current = onPinChange;
  }, [onPinChange]);

  useEffect(() => {
    let isMounted = true;
    const containerElement = containerRef.current;

    void import('leaflet').then((L: LeafletModule) => {
      if (!isMounted || !containerElement) return;

      const leafletContainer = containerElement as HTMLDivElement & { _leaflet_id?: number };
      if (leafletContainer._leaflet_id) {
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }
        leafletContainer._leaflet_id = undefined;
      }

      const start = initialCoordsRef.current;
      const mapInstance = L.map(containerElement).setView([start.lat, start.lng], 15);
      mapRef.current = mapInstance;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapInstance);

      const customIcon = L.divIcon({
        className: 'bharatgig-pin-marker',
        html: PIN_MARKER_HTML,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const markerInstance = L.marker([start.lat, start.lng], {
        draggable: true,
        icon: customIcon,
      }).addTo(mapInstance);
      markerRef.current = markerInstance;

      markerInstance.on('dragend', () => {
        const position = markerInstance.getLatLng();
        onPinChangeRef.current(position.lat, position.lng);
      });

      mapInstance.on('click', (event: LeafletNamespace.LeafletMouseEvent) => {
        markerInstance.setLatLng(event.latlng);
        onPinChangeRef.current(event.latlng.lat, event.latlng.lng);
      });
    });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      if (containerElement) {
        const leafletContainer = containerElement as HTMLDivElement & { _leaflet_id?: number };
        leafletContainer._leaflet_id = undefined;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
      mapRef.current.panTo([coords.lat, coords.lng]);
    }
  }, [coords.lat, coords.lng]);

  return <div ref={containerRef} className="w-full h-full" />;
};
