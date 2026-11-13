import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, Clock, MapPin, Navigation, Route } from 'lucide-react';
import { ShipmentTrackingRecord } from '../types/store';
import {
  LatLngPoint,
  getStageMeta,
  interpolatePolylinePoint,
} from '../utils/tracking';

interface PackageTrackingMapProps {
  shipment: ShipmentTrackingRecord;
}

const DEFAULT_INDIA_CENTER: LatLngPoint = { lat: 19.076, lng: 72.8777 };

const MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ||
  (typeof process !== 'undefined'
    ? (process.env.GOOGLE_MAPS_API_KEY as string | undefined)
    : undefined) ||
  '';

function notifyMapsQuotaExceeded() {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

function extractLatLng(
  loc:
    | { lat: number | (() => number); lng: number | (() => number) }
    | null
    | undefined
): LatLngPoint | null {
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat === 'number' && typeof lng === 'number') {
    return { lat, lng };
  }
  return null;
}

function slicePathToProgress(
  path: LatLngPoint[],
  progress: number
): LatLngPoint[] {
  if (path.length < 2 || progress <= 0) return [];
  if (progress >= 1) return path;

  const { position } = interpolatePolylinePoint(path, progress);
  const cutoffIdx = Math.max(1, Math.floor(progress * (path.length - 1)));
  const sliced = path.slice(0, cutoffIdx + 1);
  if (position) {
    sliced.push(position);
  }
  return sliced;
}

interface RouteOverlayProps {
  shipment: ShipmentTrackingRecord;
  animatedProgress: number;
  onRouteTelemetry: (info: {
    distanceKm: number;
    durationText: string;
    originCoords: LatLngPoint | null;
    destinationCoords: LatLngPoint | null;
    pathPoints: LatLngPoint[];
  }) => void;
  onLoadingChange: (loading: boolean) => void;
  onRouteError: (message: string | null) => void;
}

function ShipmentRouteOverlay({
  shipment,
  animatedProgress,
  onRouteTelemetry,
  onLoadingChange,
  onRouteError,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const progressPolylineRef = useRef<google.maps.Polyline | null>(null);
  const pathPointsRef = useRef<LatLngPoint[]>([]);
  const latestProgressRef = useRef(animatedProgress);
  latestProgressRef.current = animatedProgress;

  useEffect(() => {
    if (!routesLib || !map) return;

    let cancelled = false;
    polylinesRef.current.forEach((poly) => poly.setMap(null));
    polylinesRef.current = [];
    if (progressPolylineRef.current) {
      progressPolylineRef.current.setMap(null);
      progressPolylineRef.current = null;
    }
    pathPointsRef.current = [];
    onRouteError(null);
    onLoadingChange(true);

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin: shipment.originAddress,
      destination: shipment.destinationAddress,
      travelMode: google.maps.TravelMode.DRIVING,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    routesLib.Route.computeRoutes(request)
      .then((res) => {
        if (cancelled) return;
        const primaryRoute = res.routes?.[0];
        if (!primaryRoute) {
          onLoadingChange(false);
          onRouteError('Unable to locate a road corridor for this address.');
          return;
        }

        const basePolylines = primaryRoute.createPolylines();
        const createdPolylines: google.maps.Polyline[] = [];
        const extractedPath: LatLngPoint[] = [];

        basePolylines.forEach((polyline) => {
          const pathArray = polyline.getPath().getArray();
          for (const pt of pathArray) {
            const parsed = extractLatLng(pt);
            if (parsed) extractedPath.push(parsed);
          }

          // Subtle light halo casing beneath main route corridor for crisp contrast
          const casing = new google.maps.Polyline({
            path: pathArray,
            geodesic: true,
            strokeColor: '#FFFFFF',
            strokeOpacity: 0.85,
            strokeWeight: 7,
            zIndex: 10,
            map,
          });
          createdPolylines.push(casing);

          polyline.setOptions({
            strokeColor: '#2B2B29',
            strokeOpacity: 0.34,
            strokeWeight: 3.5,
            geodesic: true,
            zIndex: 11,
          });
          polyline.setMap(map);
          createdPolylines.push(polyline);
        });

        if (extractedPath.length === 0 && Array.isArray(primaryRoute.path)) {
          for (const pt of primaryRoute.path) {
            const parsed = extractLatLng(pt);
            if (parsed) extractedPath.push(parsed);
          }
        }

        polylinesRef.current = createdPolylines;
        pathPointsRef.current = extractedPath;

        if (extractedPath.length >= 2) {
          const activeLine = new google.maps.Polyline({
            path: slicePathToProgress(extractedPath, latestProgressRef.current),
            geodesic: true,
            strokeColor: '#111111',
            strokeOpacity: 0.94,
            strokeWeight: 4.5,
            zIndex: 12,
            map,
          });
          progressPolylineRef.current = activeLine;
        }

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 64,
            right: 52,
            bottom: 52,
            left: 52,
          });
        }

        const leg0 = primaryRoute.legs?.[0];
        const originCoords =
          extractLatLng(leg0?.startLocation) ?? extractedPath[0] ?? null;
        const destinationCoords =
          extractLatLng(leg0?.endLocation) ??
          extractedPath[extractedPath.length - 1] ??
          null;

        const distanceMeters = primaryRoute.distanceMeters ?? 0;
        const durationMillis = primaryRoute.durationMillis ?? 0;
        const totalHours = Math.floor(durationMillis / 3600000);
        const remMins = Math.round((durationMillis % 3600000) / 60000);
        const durationText =
          totalHours > 0 ? `${totalHours} hr ${remMins} min` : `${remMins} min`;

        onRouteTelemetry({
          distanceKm: Number((distanceMeters / 1000).toFixed(1)),
          durationText,
          originCoords,
          destinationCoords,
          pathPoints: extractedPath,
        });
        onLoadingChange(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onLoadingChange(false);
        const message =
          err instanceof Error ? err.message : 'Unable to load route data.';
        if (
          message.includes('RESOURCE_EXHAUSTED') ||
          message.includes('OVER_QUERY_LIMIT') ||
          message.includes('Quota')
        ) {
          notifyMapsQuotaExceeded();
        }
        onRouteError(
          'Unable to compute live route telemetry right now. Check destination address or try again.'
        );
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((poly) => poly.setMap(null));
      polylinesRef.current = [];
      if (progressPolylineRef.current) {
        progressPolylineRef.current.setMap(null);
        progressPolylineRef.current = null;
      }
    };
  }, [
    routesLib,
    map,
    shipment.originAddress,
    shipment.destinationAddress,
    onLoadingChange,
    onRouteError,
    onRouteTelemetry,
  ]);

  useEffect(() => {
    if (!progressPolylineRef.current || pathPointsRef.current.length < 2) {
      return;
    }
    progressPolylineRef.current.setPath(
      slicePathToProgress(pathPointsRef.current, animatedProgress)
    );
  }, [animatedProgress]);

  return null;
}

function CourierMarkerPin({
  position,
  title,
  stageLabel,
  orderNumber,
  courierPartner,
}: {
  position: LatLngPoint;
  title: string;
  stageLabel: string;
  orderNumber: string;
  courierPartner: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        zIndex={1000}
        title={title}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <div className="flex items-center gap-1.5 border border-white/25 bg-[#111111]/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_8px_22px_rgba(17,17,17,0.32)] transition-transform duration-200 hover:scale-[1.03]">
          <Navigation className="h-3 w-3 text-[#E2CEAA]" aria-hidden="true" />
          <span>Courier · #{orderNumber}</span>
        </div>
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
          <div className="min-w-[190px] p-1 text-xs text-[#111111]">
            <p className="font-semibold uppercase tracking-[0.1em]">
              {stageLabel}
            </p>
            <p className="mt-1 text-[#555553]">{courierPartner}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function EndpointMarker({
  position,
  label,
  detail,
  accent,
}: {
  position: LatLngPoint;
  label: string;
  detail: string;
  accent: 'origin' | 'destination' | 'delivered';
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  const pinPalette =
    accent === 'origin'
      ? { background: '#111111', borderColor: '#111111', glyphColor: '#FFFFFF' }
      : accent === 'delivered'
      ? { background: '#225438', borderColor: '#173A26', glyphColor: '#FFFFFF' }
      : { background: '#8C6D46', borderColor: '#5B462C', glyphColor: '#FFFFFF' };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={label}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Pin
          background={pinPalette.background}
          borderColor={pinPalette.borderColor}
          glyphColor={pinPalette.glyphColor}
        />
      </AdvancedMarker>

      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="max-w-[220px] p-1 text-xs text-[#111111]">
            <p className="font-semibold uppercase tracking-[0.08em]">{label}</p>
            <p className="mt-1 text-[#555553]">{detail}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function TrackingMapCanvas({ shipment }: PackageTrackingMapProps) {
  const apiStatus = useApiLoadingStatus();
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(true);
  const [telemetry, setTelemetry] = useState<{
    distanceKm: number;
    durationText: string;
    originCoords: LatLngPoint | null;
    destinationCoords: LatLngPoint | null;
    pathPoints: LatLngPoint[];
  }>({
    distanceKm: 0,
    durationText: '',
    originCoords: null,
    destinationCoords: null,
    pathPoints: [],
  });

  useEffect(() => {
    if (apiStatus === APILoadingStatus.AUTH_FAILURE) {
      notifyMapsQuotaExceeded();
    }
  }, [apiStatus]);

  const handleRouteTelemetry = useCallback(
    (info: {
      distanceKm: number;
      durationText: string;
      originCoords: LatLngPoint | null;
      destinationCoords: LatLngPoint | null;
      pathPoints: LatLngPoint[];
    }) => {
      setTelemetry(info);
    },
    []
  );

  const stageMeta = getStageMeta(shipment.stage);
  const [animatedProgress, setAnimatedProgress] = useState(stageMeta.progress);
  const animatedProgressRef = useRef(stageMeta.progress);

  // Smoothly ease courier progress along the live road polyline across milestone updates
  useEffect(() => {
    const startVal = animatedProgressRef.current;
    const targetVal = stageMeta.progress;
    if (Math.abs(targetVal - startVal) < 0.002) {
      animatedProgressRef.current = targetVal;
      setAnimatedProgress(targetVal);
      return;
    }

    let rafId = 0;
    const durationMs = 680;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-in-out
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const next = startVal + (targetVal - startVal) * eased;
      animatedProgressRef.current = next;
      setAnimatedProgress(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [stageMeta.progress]);

  const courierState = useMemo(
    () => interpolatePolylinePoint(telemetry.pathPoints, animatedProgress),
    [telemetry.pathPoints, animatedProgress]
  );

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="flex h-[420px] w-full flex-col items-center justify-center border border-[#DCDCD8] bg-[#F5F5F3] p-6 text-center shadow-[0_12px_32px_-18px_rgba(17,17,17,0.12)] sm:h-[500px]">
        <AlertTriangle className="h-7 w-7 text-[#8C6D46]" aria-hidden="true" />
        <h3 className="mt-3 font-serif text-xl text-[#111111]">
          Google Maps service unavailable
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#555553]">
          Live map tiles could not initialize right now. Your order telemetry for{' '}
          <strong className="text-[#111111]">#{shipment.orderNumber}</strong> ({stageMeta.label}) remains active below.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative h-[420px] w-full overflow-hidden border border-[#DCDCD8] bg-[#EFEFED] shadow-[0_14px_38px_-18px_rgba(17,17,17,0.16)] transition-shadow duration-300 hover:shadow-[0_18px_44px_-18px_rgba(17,17,17,0.22)] sm:h-[500px]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={DEFAULT_INDIA_CENTER}
          defaultZoom={5}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="h-full w-full"
        >
          <ShipmentRouteOverlay
            shipment={shipment}
            animatedProgress={animatedProgress}
            onRouteTelemetry={handleRouteTelemetry}
            onLoadingChange={setRouteLoading}
            onRouteError={setRouteError}
          />

          {telemetry.originCoords && (
            <EndpointMarker
              position={telemetry.originCoords}
              label="NEW WAY Atelier Origin"
              detail={shipment.originAddress}
              accent="origin"
            />
          )}

          {telemetry.destinationCoords && (
            <EndpointMarker
              position={telemetry.destinationCoords}
              label={
                shipment.stage === 'delivered'
                  ? 'Delivered Destination'
                  : 'Delivery Destination'
              }
              detail={shipment.destinationAddress}
              accent={shipment.stage === 'delivered' ? 'delivered' : 'destination'}
            />
          )}

          {courierState.position && !shipment.isCancelled && (
            <CourierMarkerPin
              position={courierState.position}
              title={`Courier for #${shipment.orderNumber}`}
              stageLabel={stageMeta.label}
              orderNumber={shipment.orderNumber}
              courierPartner={shipment.courierPartner}
            />
          )}
        </GoogleMap>

        {/* Refined Floating Editorial Corridor Badge */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 w-[238px] border border-[#DCDCD8] bg-white/95 px-3.5 py-2.5 text-[#111111] shadow-[0_8px_24px_-12px_rgba(17,17,17,0.22)]">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#666664]">
            <span>{routeLoading ? 'Syncing Corridor' : 'Live Corridor'}</span>
            <span className="tabular-nums text-[#111111]">
              {Math.round(animatedProgress * 100)}%
            </span>
          </div>
          <p className="mt-1 truncate text-xs font-medium text-[#111111]">
            Mumbai → {shipment.destinationAddress.split(',').slice(-2, -1)[0]?.trim() || 'Destination'}
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden bg-[#ECECE8]">
            <div
              className="h-full bg-[#111111] transition-[width] duration-300 ease-out"
              style={{ width: `${Math.max(4, Math.round(animatedProgress * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Smooth Editorial Telemetry Summary Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#DCDCD8] bg-white px-4 py-3 text-xs shadow-[0_6px_20px_-14px_rgba(17,17,17,0.12)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[#444442]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#111111]" aria-hidden="true" />
            <span>
              <strong className="font-medium text-[#111111]">Route:</strong>{' '}
              Mumbai Atelier → {shipment.destinationAddress.split(',')[0]}
            </span>
          </span>
          {telemetry.distanceKm > 0 && (
            <span className="inline-flex items-center gap-1.5 border-l border-[#E5E5E2] pl-4 tabular-nums">
              <Route className="h-3.5 w-3.5 text-[#111111]" aria-hidden="true" />
              <span>{telemetry.distanceKm.toLocaleString('en-IN')} km</span>
            </span>
          )}
          {telemetry.durationText && (
            <span className="inline-flex items-center gap-1.5 border-l border-[#E5E5E2] pl-4 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#111111]" aria-hidden="true" />
              <span>Transit drive ~{telemetry.durationText}</span>
            </span>
          )}
        </div>

        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#555553]">
          AWB: {shipment.trackingCode}
        </span>
      </div>

      {routeError && (
        <p className="mt-2 border border-[#9B2C2C]/30 bg-[#FFF5F5] px-3.5 py-2 text-xs text-[#9B2C2C]">
          {routeError}
        </p>
      )}
    </div>
  );
}

export function PackageTrackingMap({ shipment }: PackageTrackingMapProps) {
  if (!MAPS_API_KEY) {
    return (
      <div className="flex h-[420px] w-full flex-col items-center justify-center border border-[#DCDCD8] bg-[#F5F5F3] p-6 text-center sm:h-[500px]">
        <MapPin className="h-7 w-7 text-[#666664]" aria-hidden="true" />
        <h3 className="mt-3 font-serif text-xl text-[#111111]">
          Google Maps key not yet active
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#555553]">
          Restart or configure <code className="bg-white px-1 py-0.5">VITE_GOOGLE_MAPS_API_KEY</code> to load interactive Google Maps route tracking. Switch to the 3D Parcel Inspector tab to inspect the shipment in 3D.
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['routes', 'marker']}
      language="en"
      region="IN"
    >
      <TrackingMapCanvas shipment={shipment} />
    </APIProvider>
  );
}
