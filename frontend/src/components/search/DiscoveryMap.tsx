import { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Map, Navigation, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DiscoveryBounds } from '../../types';
import {
  CHEFCHAOUEN_BOUNDS,
  DiscoveryCluster,
  DiscoveryPoint,
  MARRAKECH_MEDINA_BOUNDS,
  MOROCCO_BOUNDS,
} from './discoveryMapUtils';

type MapMarkerPoint = {
  id: string;
  type: DiscoveryPoint['type'] | 'cluster';
  label: string;
  latitude: number;
  longitude: number;
  meta?: string;
  count: number;
};

type MapboxRuntime = {
  accessToken: string;
  Map: new (options: Record<string, unknown>) => {
    on: (event: string, callback: () => void) => void;
    off: (event: string, callback: () => void) => void;
    remove: () => void;
    getBounds: () => {
      getWest: () => number;
      getSouth: () => number;
      getEast: () => number;
      getNorth: () => number;
    };
  };
  Marker: new (options?: Record<string, unknown>) => {
    setLngLat: (lngLat: [number, number]) => {
      setPopup: (popup: unknown) => {
        addTo: (map: unknown) => unknown;
      };
      addTo: (map: unknown) => unknown;
    };
    remove: () => void;
  };
  Popup: new (options?: Record<string, unknown>) => {
    setHTML: (html: string) => unknown;
  };
  NavigationControl: new (options?: Record<string, unknown>) => unknown;
};

declare global {
  interface Window {
    mapboxgl?: MapboxRuntime;
  }
}

interface DiscoveryMapProps {
  points: DiscoveryPoint[];
  clusters?: DiscoveryCluster[];
  bounds: DiscoveryBounds;
  onBoundsChange: (bounds: DiscoveryBounds) => void;
  loading?: boolean;
  viewport?: {
    area_km2?: number | null;
    density_per_km2?: number | null;
    diagonal_km?: number | null;
    result_count: number;
    cluster_count: number;
  };
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
const MAPBOX_STYLE = import.meta.env.VITE_MAPBOX_STYLE || 'mapbox://styles/mapbox/standard';
const MAPBOX_SCRIPT_ID = 'freewings-mapbox-gl-script';
const MAPBOX_STYLE_ID = 'freewings-mapbox-gl-style';

const presets = [
  { label: 'Morocco', bounds: MOROCCO_BOUNDS },
  { label: 'Marrakech Medina', bounds: MARRAKECH_MEDINA_BOUNDS },
  { label: 'Chefchaouen', bounds: CHEFCHAOUEN_BOUNDS },
];

const centerFor = (bounds: DiscoveryBounds) => ({
  latitude: (bounds.south + bounds.north) / 2,
  longitude: (bounds.west + bounds.east) / 2,
});

const boundsEqual = (a: DiscoveryBounds, b: DiscoveryBounds) => (
  Math.abs(a.west - b.west) < 0.0001
  && Math.abs(a.south - b.south) < 0.0001
  && Math.abs(a.east - b.east) < 0.0001
  && Math.abs(a.north - b.north) < 0.0001
);

const loadMapbox = () => new Promise<MapboxRuntime>((resolve, reject) => {
  if (window.mapboxgl) {
    resolve(window.mapboxgl);
    return;
  }

  if (!document.getElementById(MAPBOX_STYLE_ID)) {
    const link = document.createElement('link');
    link.id = MAPBOX_STYLE_ID;
    link.rel = 'stylesheet';
    link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.css';
    document.head.appendChild(link);
  }

  const current = document.getElementById(MAPBOX_SCRIPT_ID) as HTMLScriptElement | null;
  if (current) {
    current.addEventListener('load', () => window.mapboxgl ? resolve(window.mapboxgl) : reject(new Error('Mapbox failed to initialize.')), { once: true });
    current.addEventListener('error', () => reject(new Error('Mapbox could not be loaded.')), { once: true });
    return;
  }

  const script = document.createElement('script');
  script.id = MAPBOX_SCRIPT_ID;
  script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.js';
  script.async = true;
  script.onload = () => window.mapboxgl ? resolve(window.mapboxgl) : reject(new Error('Mapbox failed to initialize.'));
  script.onerror = () => reject(new Error('Mapbox could not be loaded.'));
  document.head.appendChild(script);
});

const sanitize = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
}[character] ?? character));

const colorFor = (type: DiscoveryPoint['type'] | 'cluster') => ({
  destinations: '#0f766e',
  hotels: '#f97316',
  tours: '#2563eb',
  cluster: '#0f172a',
}[type]);

const formatCoord = (value: number) => value.toFixed(4);

const DiscoveryMap = ({ points, clusters = [], bounds, onBoundsChange, loading = false, viewport }: DiscoveryMapProps) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<InstanceType<MapboxRuntime['Map']> | null>(null);
  const markersRef = useRef<Array<{ remove: () => void }>>([]);
  const [mapboxReady, setMapboxReady] = useState(false);
  const [mapboxError, setMapboxError] = useState<string | null>(null);

  const center = useMemo(() => centerFor(bounds), [bounds]);
  const mapMarkers = useMemo<MapMarkerPoint[]>(() => (
    clusters.length > 0
      ? clusters.map((cluster) => ({
          id: cluster.id,
          type: 'cluster',
          label: `${cluster.count} places`,
          latitude: cluster.latitude,
          longitude: cluster.longitude,
          meta: Object.entries(cluster.types).map(([type, count]) => `${count} ${type}`).join(' · '),
          count: cluster.count,
        }))
      : points.map((point) => ({ ...point, count: 1 }))
  ), [clusters, points]);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current || mapRef.current) return;
    let disposed = false;

    loadMapbox()
      .then((mapboxgl) => {
        if (disposed || !containerRef.current) return;

        mapboxgl.accessToken = MAPBOX_TOKEN;
        const map = new mapboxgl.Map({
          container: containerRef.current,
          style: MAPBOX_STYLE,
          center: [center.longitude, center.latitude],
          zoom: boundsEqual(bounds, MOROCCO_BOUNDS) ? 5 : 12,
          attributionControl: false,
        });

        const updateFromMap = () => {
          const next = map.getBounds();
          onBoundsChange({
            west: Number(next.getWest().toFixed(6)),
            south: Number(next.getSouth().toFixed(6)),
            east: Number(next.getEast().toFixed(6)),
            north: Number(next.getNorth().toFixed(6)),
          });
        };

        map.on('moveend', updateFromMap);
        mapRef.current = map;
        setMapboxReady(true);
      })
      .catch((error) => {
        if (!disposed) setMapboxError(error instanceof Error ? error.message : 'mapbox-load-failed');
      });

    return () => {
      disposed = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [bounds, center.latitude, center.longitude, onBoundsChange]);

  useEffect(() => {
    if (!mapboxReady || !mapRef.current || !window.mapboxgl) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = mapMarkers.map((point) => {
      const markerEl = document.createElement('div');
      markerEl.className = point.type === 'cluster' ? 'discovery-mapbox-cluster' : 'discovery-mapbox-marker';
      markerEl.style.backgroundColor = colorFor(point.type);
      markerEl.textContent = point.count > 1 ? String(point.count) : '';
      markerEl.setAttribute('aria-label', `${point.type}: ${point.label}`);

      return new window.mapboxgl!.Marker({ element: markerEl })
        .setLngLat([point.longitude, point.latitude])
        .setPopup(new window.mapboxgl!.Popup({ offset: 18 }).setHTML(`
          <strong>${sanitize(point.label)}</strong>
          <span>${sanitize(point.meta || point.type)}</span>
        `))
        .addTo(mapRef.current!);
    }) as Array<{ remove: () => void }>;
  }, [mapMarkers, mapboxReady]);

  const fallbackPoints = mapMarkers.map((point) => {
    const x = ((point.longitude - bounds.west) / Math.max(bounds.east - bounds.west, 0.0001)) * 100;
    const y = (1 - ((point.latitude - bounds.south) / Math.max(bounds.north - bounds.south, 0.0001))) * 100;

    return {
      ...point,
      x: Math.min(94, Math.max(6, x)),
      y: Math.min(88, Math.max(10, y)),
    };
  });

  return (
    <section className="discovery-map-shell" aria-label={t('search.map.sectionAria')}>
      <div className="discovery-map-toolbar">
        <div>
          <span className="discovery-map-eyebrow">{t('search.map.eyebrow')}</span>
          <h2>{t('search.map.title')}</h2>
        </div>
        <div className="discovery-map-presets" aria-label={t('search.map.presetsAria')}>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={boundsEqual(bounds, preset.bounds) ? 'discovery-map-preset-active' : 'discovery-map-preset'}
              onClick={() => onBoundsChange(preset.bounds)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="discovery-map-stage">
        {MAPBOX_TOKEN ? (
          <div ref={containerRef} className="discovery-mapbox-canvas" aria-label={t('search.map.canvasAria')} />
        ) : (
          <div className="discovery-fallback-map" role="img" aria-label={t('search.map.fallbackAria')}>
            <div className="discovery-map-grid" />
            <div className="discovery-map-compass">
              <Navigation size={16} />
              <span>N</span>
            </div>
            {fallbackPoints.map((point) => (
              <div
                key={`${point.type}-${point.id}`}
                className={`discovery-map-pin discovery-map-pin-${point.type}`}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                title={`${point.label} (${formatCoord(point.latitude)}, ${formatCoord(point.longitude)})`}
              >
                <span>{point.count > 1 ? point.count : point.type.slice(0, 1).toUpperCase()}</span>
              </div>
            ))}
            {fallbackPoints.length === 0 && (
              <div className="discovery-map-empty">
                <Search size={22} />
                <span>{t('search.map.empty')}</span>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="discovery-map-loading" role="status" aria-live="polite">
            <Crosshair size={18} />
            {t('search.map.refreshing')}
          </div>
        )}
      </div>

      <div className="discovery-map-footer">
        <span><Map size={15} /> {t('search.map.visiblePins', { count: points.length })}</span>
        {viewport?.density_per_km2 != null && (
          <span>{viewport.density_per_km2}/km² · {viewport.cluster_count} clusters</span>
        )}
        <span>{formatCoord(bounds.south)}, {formatCoord(bounds.west)} {'->'} {formatCoord(bounds.north)}, {formatCoord(bounds.east)}</span>
      </div>

      {!MAPBOX_TOKEN && (
        <p className="discovery-map-note">
          {t('search.map.credentialsNote')}
        </p>
      )}
      {mapboxError && <p className="discovery-map-note discovery-map-note-error">{t('search.map.loadError')}</p>}
    </section>
  );
};

export default DiscoveryMap;
