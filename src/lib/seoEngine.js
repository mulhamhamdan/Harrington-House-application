/**
 * Harrington House — Enterprise Odoo-Grade SEO Engine
 * Handles dynamic HEAD updates for SPA routing:
 * - Multilingual Hreflang tags (en, ar, fr, x-default)
 * - Canonical URLs with language query parameters
 * - HTML lang & dir attributes
 * - Open Graph & Twitter dynamic metadata cards
 * - Dynamic JSON-LD Schema.org graphs (Course, FAQPage, BreadcrumbList, Event, Organization)
 */

export function updateSeoHead({ language, tab, metadata }) {
  if (typeof document === 'undefined') return;

  const currentLang = language || 'en';
  const currentTab = tab || 'welcome';
  const cleanPath = currentTab === 'welcome' ? '/' : `/${currentTab}`;
  const baseUrl = 'https://theharrington.org';
  const currentUrl = `${baseUrl}${cleanPath}?lang=${currentLang}`;

  // 1. Update HTML document lang and dir attributes
  const isRtl = currentLang === 'ar';
  document.documentElement.setAttribute('lang', currentLang);
  document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');

  // 2. Update Title
  if (metadata.title) {
    document.title = metadata.title;
  }

  // 3. Helper to create or update meta tags
  const setMetaTag = (attribute, nameOrProperty, value) => {
    if (!value) return;
    let elem = document.querySelector(`meta[${attribute}="${nameOrProperty}"]`);
    if (!elem) {
      elem = document.createElement('meta');
      elem.setAttribute(attribute, nameOrProperty);
      document.head.appendChild(elem);
    }
    elem.setAttribute('content', value);
  };

  // Standard Meta Tags
  setMetaTag('name', 'description', metadata.description);
  setMetaTag('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

  // Open Graph Meta Tags (Odoo Standard)
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', 'Harrington House Educational Centre');
  setMetaTag('property', 'og:title', metadata.title);
  setMetaTag('property', 'og:description', metadata.description);
  setMetaTag('property', 'og:url', currentUrl);
  setMetaTag('property', 'og:image', metadata.ogImage ? `${baseUrl}${metadata.ogImage}` : `${baseUrl}/purpose-image.png`);
  
  const ogLocaleMap = { en: 'en_US', ar: 'ar_DZ', fr: 'fr_FR' };
  setMetaTag('property', 'og:locale', ogLocaleMap[currentLang] || 'en_US');

  // Twitter Meta Tags
  setMetaTag('property', 'twitter:card', 'summary_large_image');
  setMetaTag('property', 'twitter:url', currentUrl);
  setMetaTag('property', 'twitter:title', metadata.title);
  setMetaTag('property', 'twitter:description', metadata.description);
  setMetaTag('property', 'twitter:image', metadata.ogImage ? `${baseUrl}${metadata.ogImage}` : `${baseUrl}/purpose-image.png`);

  // 4. Update Canonical Link
  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', currentUrl);

  // 5. Update Multilingual Hreflang Links (Odoo Multi-Language Architecture)
  const availableLangs = [
    { code: 'en', url: `${baseUrl}${cleanPath}?lang=en` },
    { code: 'ar', url: `${baseUrl}${cleanPath}?lang=ar` },
    { code: 'fr', url: `${baseUrl}${cleanPath}?lang=fr` }
  ];

  // Remove existing hreflang tags to avoid duplicates
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => el.remove());

  // Inject fresh hreflang links
  availableLangs.forEach(({ code, url }) => {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', code);
    link.setAttribute('href', url);
    document.head.appendChild(link);
  });

  // x-default set to English per user configuration
  const xDefaultLink = document.createElement('link');
  xDefaultLink.setAttribute('rel', 'alternate');
  xDefaultLink.setAttribute('hreflang', 'x-default');
  xDefaultLink.setAttribute('href', `${baseUrl}${cleanPath}?lang=en`);
  document.head.appendChild(xDefaultLink);

  // 6. Dynamic JSON-LD Structured Data Schema Graph
  let scriptTag = document.getElementById('seo-dynamic-jsonld');
  if (!scriptTag) {
    scriptTag = document.createElement('script');
    scriptTag.setAttribute('id', 'seo-dynamic-jsonld');
    scriptTag.setAttribute('type', 'application/ld+json');
    document.head.appendChild(scriptTag);
  }

  // Construct JSON-LD graph combining Organization, Person, Breadcrumbs, and Page Schemas
  const schemaGraph = [
    {
      "@type": "EducationalOrganization",
      "@id": "https://theharrington.org/#organization",
      "name": "Harrington House Educational Centre",
      "url": "https://theharrington.org/",
      "logo": "https://theharrington.org/logo.png",
      "image": "https://theharrington.org/hero-bg.png",
      "telephone": ["+971528018865", "+213542979668", "+33768796208"],
      "email": "info@theharrington.org",
      "sameAs": [
        "https://www.facebook.com/harringtondz",
        "https://www.instagram.com/theharrington.house?igsh=Mjh1ODVrOWtybm1s",
        "https://www.linkedin.com/company/harrington-house-academy/"
      ],
      "description": "Harrington House is an educational centre in Sidi Bel Abbes, Algeria, dedicated to making quality education accessible for everyone — especially girls and underserved communities.",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Sidi Bel Abbes",
        "addressCountry": "DZ"
      },
      "parentOrganization": {
        "@type": "EducationalOrganization",
        "name": "Mindots Academy Dubai",
        "url": "https://www.mindots.institute"
      }
    },
    {
      "@type": "Person",
      "@id": "https://theharrington.org/#founder",
      "name": "Dr. Nadir Kateb",
      "jobTitle": "Founder & Head Teacher",
      "worksFor": {
        "@id": "https://theharrington.org/#organization"
      },
      "alumniOf": [
        { "@type": "EducationalOrganization", "name": "University of Oxford" },
        { "@type": "EducationalOrganization", "name": "University of Barcelona" },
        { "@type": "EducationalOrganization", "name": "University of Bordeaux" }
      ]
    }
  ];

  // Add BreadcrumbList Schema
  if (metadata.breadcrumbs && Array.isArray(metadata.breadcrumbs)) {
    schemaGraph.push({
      "@type": "BreadcrumbList",
      "@id": `${currentUrl}#breadcrumb`,
      "itemListElement": metadata.breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "name": item.name,
        "item": item.url ? `${baseUrl}${item.url}` : undefined
      }))
    });
  }

  // Add Page-Specific Schemas (Course, FAQPage, Event)
  if (metadata.jsonLd && Array.isArray(metadata.jsonLd)) {
    schemaGraph.push(...metadata.jsonLd);
  } else if (metadata.jsonLd) {
    schemaGraph.push(metadata.jsonLd);
  }

  scriptTag.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": schemaGraph
  }, null, 2);
}
