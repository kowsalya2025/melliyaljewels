import { useEffect } from 'react';

const SITE_ORIGIN = 'https://melliyaljewels.vercel.app';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/logo.png`;

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Updates per-route document title, meta description, canonical URL, Open Graph tags, and optional JSON-LD schema.
 */
export default function SeoHead({
  title,
  description,
  keywords,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  jsonLd = null,
}) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | MelliYaal Boutique (மெல்லியாழ்)`
      : 'MelliYaal Boutique (மெல்லியாழ்) | South Indian AD Stone & Antique Bangles Online';
    const desc =
      description ||
      'Shop handcrafted South Indian AD stone, Kemp Lakshmi & antique gold bangles (sizes 2.2–2.8) from MelliYaal Boutique (மெல்லியாழ்), Paramathi Velur, Namakkal. Order via WhatsApp or COD.';
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;

    document.title = fullTitle;
    upsertMeta('name', 'description', desc);
    if (keywords) upsertMeta('name', 'keywords', keywords);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', image || DEFAULT_IMAGE);
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', desc);
    upsertMeta('name', 'twitter:image', image || DEFAULT_IMAGE);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const scriptId = 'melliyal-page-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript || document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, keywords, path, image, type, jsonLd]);

  return null;
}
