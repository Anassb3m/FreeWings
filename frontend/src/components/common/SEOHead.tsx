import { useEffect } from 'react';
import { CHEFCHAOUEN_HERO_IMAGE_PREVIEW } from '../../lib/ux';

interface SEOHeadProps {
  title: string;
  description: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article';
  schema?: Record<string, unknown>;
}

const SITE_NAME = 'FreeWings';
const SITE_URL = 'https://freewings.ma';
const DEFAULT_IMAGE = CHEFCHAOUEN_HERO_IMAGE_PREVIEW;

const setMeta = (selector: string, attribute: 'content' | 'href', value: string) => {
  const element = document.head.querySelector(selector);
  if (element) {
    element.setAttribute(attribute, value);
  }
};

const ensureMeta = (selector: string, create: () => HTMLMetaElement | HTMLLinkElement) => {
  const current = document.head.querySelector(selector);
  if (current) return current;

  const element = create();
  document.head.appendChild(element);
  return element;
};

const SEOHead = ({ title, description, image, url, type = 'website', schema }: SEOHeadProps) => {
  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`;
    const fullImage = image || DEFAULT_IMAGE;
    const fullUrl = url ? `${SITE_URL}${url}` : SITE_URL;

    document.title = fullTitle;

    ensureMeta('meta[name="description"]', () => {
      const meta = document.createElement('meta');
      meta.name = 'description';
      return meta;
    });
    ensureMeta('link[rel="canonical"]', () => {
      const link = document.createElement('link');
      link.rel = 'canonical';
      return link;
    });

    [
      ['meta[property="og:type"]', 'property', 'og:type', type],
      ['meta[property="og:title"]', 'property', 'og:title', fullTitle],
      ['meta[property="og:description"]', 'property', 'og:description', description],
      ['meta[property="og:image"]', 'property', 'og:image', fullImage],
      ['meta[property="og:url"]', 'property', 'og:url', fullUrl],
      ['meta[property="og:site_name"]', 'property', 'og:site_name', SITE_NAME],
      ['meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image'],
      ['meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle],
      ['meta[name="twitter:description"]', 'name', 'twitter:description', description],
      ['meta[name="twitter:image"]', 'name', 'twitter:image', fullImage],
    ].forEach(([selector, key, name, value]) => {
      ensureMeta(selector, () => {
        const meta = document.createElement('meta');
        meta.setAttribute(key, name);
        return meta;
      });
      setMeta(selector, 'content', value);
    });

    setMeta('meta[name="description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', fullUrl);

    const existingJsonLd = document.head.querySelector('script[data-freewings-jsonld="true"]');
    existingJsonLd?.remove();

    if (schema) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.freewingsJsonld = 'true';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }

    return () => {
      document.head.querySelector('script[data-freewings-jsonld="true"]')?.remove();
    };
  }, [description, image, schema, title, type, url]);

  return null;
};

export default SEOHead;
