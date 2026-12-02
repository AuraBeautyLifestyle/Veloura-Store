import type { StoreProduct, StoreSettings } from '../types/store';

function upsertMeta(selector: string, attrs: Record<string, string>, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyStoreThemeAndSeo(
  settings: StoreSettings,
  options: {
    pageTitle?: string;
    description?: string;
    product?: StoreProduct;
    path?: string;
  } = {}
): void {
  // Apply dynamic theme CSS variables
  const root = document.documentElement;
  root.style.setProperty('--font-heading', `'${settings.headingFont}', sans-serif`);
  root.style.setProperty('--font-body', `'${settings.bodyFont}', sans-serif`);
  root.style.setProperty('--base-font-size', `${settings.baseFontSize || 16}px`);
  root.style.setProperty('--color-bg', settings.backgroundColor || '#FFFFFF');
  root.style.setProperty('--color-surface', settings.surfaceColor || '#F4EBD9');
  root.style.setProperty('--color-button', settings.buttonColor || '#1E1C1A');
  root.style.setProperty('--color-accent', settings.accentColor || '#8B6E43');

  // Apply dynamic Favicon
  if (settings.faviconUrl) {
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.href = settings.faviconUrl;
  }

  // Dynamic SEO Title, Meta Description, OpenGraph, Twitter Cards & Schema.org JSON-LD
  const fullTitle = options.pageTitle
    ? `${options.pageTitle} — ${settings.storeName}`
    : `${settings.storeName} — ${settings.tagline}`;
  const description =
    options.description ||
    settings.policies.about.slice(0, 158) ||
    `${settings.storeName}: مستحضرات التجميل والعناية المغربية بالدرهم المغربي والدفع عند الاستلام.`;
  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${options.path || window.location.pathname}`
      : '/';

  document.title = fullTitle;
  upsertMeta('meta[name="description"]', { name: 'description' }, description);
  upsertMeta('meta[property="og:title"]', { property: 'og:title' }, fullTitle);
  upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
  upsertMeta('meta[property="og:url"]', { property: 'og:url' }, currentUrl);
  upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, settings.storeName);
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, fullTitle);
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = currentUrl;

  const schemaData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['OnlineStore', 'HealthAndBeautyBusiness'],
        name: settings.storeName,
        description,
        url: typeof window !== 'undefined' ? window.location.origin : '',
        telephone: settings.contactPhone,
        email: settings.contactEmail,
        priceRange: '149-549 MAD',
        address: {
          '@type': 'PostalAddress',
          addressLocality: settings.contactCity,
          addressCountry: 'MA',
        },
      },
      ...(options.product
        ? [
            {
              '@type': 'Product',
              name: options.product.name,
              brand: { '@type': 'Brand', name: options.product.brand },
              description: options.product.shortDescription || options.product.description,
              image: options.product.image,
              offers: {
                '@type': 'Offer',
                price: String(options.product.price),
                priceCurrency: 'MAD',
                availability:
                  options.product.stock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
              },
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: String(options.product.rating),
                reviewCount: String(options.product.reviewCount || 12),
              },
            },
          ]
        : []),
    ],
  };

  let ldScript = document.getElementById('lilac-jsonld') as HTMLScriptElement | null;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'lilac-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(schemaData);
}
