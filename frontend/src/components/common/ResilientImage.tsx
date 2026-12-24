import { useEffect, useMemo, useState } from 'react';

type ResilientImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fallbackLabel?: string;
  fallbackKicker?: string;
  decorative?: boolean;
  timeoutMs?: number;
};

const initialsFrom = (value: string) => (
  value
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'FW'
);

const optimizedImageUrl = (value: string, width?: number) => {
  try {
    const url = new URL(value);
    const targetWidth = Math.max(480, Math.min(width || 1200, 1800));

    if (url.hostname === 'images.unsplash.com') {
      // This retired Unsplash asset exists in legacy marketplace imports.
      // Keep live and already-seeded databases visual without a destructive data rewrite.
      if (url.pathname.includes('photo-1544966503-7cc5ac882d5d')) {
        url.pathname = '/photo-1500530855697-b586d89ba3ee';
      }
      url.searchParams.set('auto', 'format');
      url.searchParams.set('fit', url.searchParams.get('fit') || 'crop');
      url.searchParams.set('w', String(targetWidth));
      url.searchParams.set('q', '76');
      return url.toString();
    }

    if (url.hostname === 'unsplash.com' && url.pathname.includes('/download')) {
      url.searchParams.set('w', String(targetWidth));
      url.searchParams.set('q', '76');
      return url.toString();
    }

    return value;
  } catch {
    return value;
  }
};

const ResilientImage = ({
  src,
  alt,
  className = '',
  width,
  height,
  loading = 'lazy',
  decoding = 'async',
  fallbackLabel,
  fallbackKicker = 'FreeWings',
  decorative = false,
  timeoutMs = 7000,
}: ResilientImageProps) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const rawSrc = typeof src === 'string' ? src.trim() : '';
  const imageSrc = useMemo(() => optimizedImageUrl(rawSrc, width), [rawSrc, width]);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);

    if (!imageSrc || loaded) return undefined;

    const timeout = window.setTimeout(() => {
      setFailed(true);
    }, timeoutMs);

    return () => window.clearTimeout(timeout);
  }, [imageSrc, loaded, timeoutMs]);

  if (!imageSrc || failed) {
    const label = fallbackLabel || (alt ? initialsFrom(alt) : 'FW');

    return (
      <div
        className={`resilient-image-fallback ${className}`}
        role={decorative ? undefined : 'img'}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : alt}
      >
        <strong>{label}</strong>
        <span>{fallbackKicker}</span>
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={decorative ? '' : alt}
      className={`${className} ${loaded ? 'resilient-image-ready' : 'resilient-image-pending'}`}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      onError={() => setFailed(true)}
      onLoad={() => setLoaded(true)}
      referrerPolicy="no-referrer"
      aria-busy={!loaded}
    />
  );
};

export default ResilientImage;
