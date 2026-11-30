// Page titles, descriptions and canonical URLs for search engines.
// Plain data and functions only (no React, no browser APIs), so the same rules are used by the
// app at runtime and by scripts/prerender.mjs, which writes one HTML file per page at build time.

export const SITE_URL = 'https://ccs.al'
export const SITE_NAME = 'C.C.S Albania'
const SUFFIX = ' | C.C.S Albania'

export const DEFAULT_DESCRIPTION =
  'C.C.S provides technology, IT solutions, infrastructure, cybersecurity, GIS, support, and product sales for the Albanian information technology market.'

const SHOP_SEO = {
  en: {
    title: `IT Hardware & Software Shop${SUFFIX}`,
    description: 'Browse C.C.S hardware and software products: laptops, desktops, monitors, printers, accessories and business software, with search, filters and quotes.',
  },
  al: {
    title: `Dyqani i produkteve IT${SUFFIX}`,
    description: 'Shfletoni produkte hardware dhe software te ofruara nga C.C.S.',
  },
}

// One entry per fixed page. `heading` is the visible page heading used in the pre-rendered HTML.
export const STATIC_PAGES = {
  '/': {
    en: {
      title: 'C.C.S Albania | Enterprise IT Systems Integrator',
      heading: 'C.C.S Albania: Enterprise IT Systems Integrator',
      description: DEFAULT_DESCRIPTION,
    },
    al: {
      title: 'C.C.S Albania | Zgjidhje IT dhe infrastrukture',
      description: 'C.C.S ofron IT, siguri, infrastrukture, GIS, suport teknik dhe produkte teknologjie per tregun shqiptar.',
    },
  },
  '/shop/': { ...SHOP_SEO, heading: 'C.C.S Shop' },
  // Same page as /shop/, so it points search engines at /shop/.
  '/products/': { ...SHOP_SEO, heading: 'C.C.S Products', canonical: '/shop/' },
  '/network-security/': {
    en: {
      title: `Network & Security Solutions${SUFFIX}`,
      heading: 'Network & Security',
      description: 'Network and security solutions that keep your business safe, compliant and always connected: firewalls, secure VPN, endpoint protection and real-time monitoring.',
    },
    al: { title: `Rrjet & Siguri${SUFFIX}` },
  },
  '/servers-storage/': {
    en: {
      title: `Servers & Storage${SUFFIX}`,
      heading: 'Servers & Storage',
      description: 'Secure, scalable, high-performance server and storage solutions designed for the growing demands of your business.',
    },
    al: { title: `Servera & Storage${SUFFIX}` },
  },
  '/infrastructure/': {
    en: {
      title: `IT Infrastructure${SUFFIX}`,
      heading: 'Infrastructure',
      description: 'Robust, reliable IT infrastructure support from C.C.S, keeping your business running smoothly with seamless network management.',
    },
    al: { title: `Infrastrukture IT${SUFFIX}` },
  },
  '/support/': {
    en: {
      title: `Technical Support${SUFFIX}`,
      heading: 'Technical Support',
      description: 'Contact C.C.S technical support: describe your issue in the form and our engineers will get back to you.',
    },
    al: { title: `Suport Teknik${SUFFIX}` },
  },
  '/products-hp/': {
    en: {
      title: `HP Business Solutions${SUFFIX}`,
      heading: 'HP Products',
      description: 'Reliable, high-performance HP solutions for business productivity, with C.C.S product selection, setup and support.',
    },
  },
  '/hp-poly/': {
    en: {
      title: `HP Poly Collaboration Solutions${SUFFIX}`,
      heading: 'HP Poly',
      description: 'HP Poly collaboration products for clear meetings, smarter rooms and reliable communication, supplied and supported by C.C.S.',
    },
  },
  '/fortinet/': {
    en: {
      title: `Fortinet Security Solutions${SUFFIX}`,
      heading: 'Fortinet',
      description: 'Fortinet security-driven networking for firewall protection, secure access and threat prevention, implemented and supported by C.C.S.',
    },
  },
  '/cisco/': {
    en: {
      title: `Cisco Networking Solutions${SUFFIX}`,
      heading: 'Cisco',
      description: 'Cisco enterprise networking and collaboration solutions for secure connectivity and productive teams, implemented and supported by C.C.S.',
    },
  },
  '/gis/': {
    en: {
      title: `GIS Services${SUFFIX}`,
      heading: 'GIS Services',
      description: 'Spatial data management, GIS analysis and reporting, map and data services (WMS/WFS) and WebGIS development from C.C.S.',
    },
    al: {
      title: `Shërbime GIS${SUFFIX}`,
      description: 'Menaxhim i të dhënave hapësinore, analiza dhe raportim GIS, shërbime hartash (WMS/WFS) dhe zhvillim WebGIS nga C.C.S.',
    },
  },
  '/case-studies/': {
    en: {
      title: `Case Studies${SUFFIX}`,
      heading: 'Case Studies',
      description: 'C.C.S case studies across IT infrastructure, cybersecurity, telecom, energy, defense, agriculture and GIS projects.',
    },
    al: { title: `Raste studimi${SUFFIX}` },
  },
  '/case-study-1/': caseStudy('Fortifying Telecom Networks: Next-Gen Firewalls for Unmatched Security', 'Telecommunications', 'Carrier-grade firewall deployment for stronger network security and scalable traffic protection.'),
  '/case-study-2/': caseStudy('Revolutionizing IT Infrastructure for a Premier Oil & Gas Enterprise', 'Oil & Gas', 'Infrastructure modernization for secure, resilient operations across demanding environments.'),
  '/case-study-3/': caseStudy('Strengthening Energy Transmission through a Comprehensive IT Infrastructure', 'Energy Transmission', 'A comprehensive IT infrastructure project supporting continuity and secure energy transmission.'),
  '/case-study-4/': caseStudy('Transforming Agricultural Research with an Innovative WEB-GIS System', 'Agriculture', 'A WEB-GIS system that improves agricultural research, mapping, and digital decision-making.'),
  '/case-study-5/': caseStudy('Fortifying Military Geospatial Data with a State-of-the-Art Information System', 'Defense', 'Secure geospatial information systems for sensitive military data and operational readiness.'),
  '/case-study-6/': caseStudy('Boosting Data Protection with Trellix DLP for a Telecom Powerhouse', 'Telecommunications', 'Data-loss-prevention implementation to protect critical telecom information flows.'),
  // Personal pages: reachable, but kept out of search results.
  '/cart/': { en: { title: `Cart${SUFFIX}`, heading: 'Cart', description: DEFAULT_DESCRIPTION }, noindex: true },
  '/checkout/': { en: { title: `Checkout${SUFFIX}`, heading: 'Checkout', description: DEFAULT_DESCRIPTION }, noindex: true },
}

function caseStudy(title, industry, body) {
  return {
    en: {
      title: `${title}${SUFFIX}`,
      heading: title,
      description: `${industry} case study: ${body}`,
    },
  }
}

// Shop categories the app has pages for (/product-category/<key>/).
export const SHOP_CATEGORY_SEO = {
  sale: ['Products on Sale', 'Produkte ne ulje'],
  hardware: ['IT Hardware', 'Hardware IT'],
  software: ['Business Software', 'Software biznesi'],
  desktop: ['Desktop Computers', 'Kompjutera desktop'],
  laptop: ['Laptops', 'Laptope'],
  monitor: ['Monitors', 'Monitore'],
  printer: ['Printers', 'Printera'],
  accessories: ['Computer Accessories', 'Aksesore kompjuteri'],
}

export function absoluteUrl(path) {
  return `${SITE_URL}${path}`
}

export function plainText(value) {
  const text = Array.isArray(value) ? value.join(' ') : String(value || '')
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncate(text, max = 158) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,.;:–-]+$/, '')}…`
}

export function productSeo(product) {
  const name = plainText(product.name)
  const brand = plainText(product.brand)
  const body = plainText(product.description)
  const lead = brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name
  return {
    title: `${name}${SUFFIX}`,
    heading: name,
    description: truncate(body ? `${lead}: ${body}` : `${lead} from C.C.S Albania. Ask for a quote, availability and delivery in Albania.`),
    canonical: absoluteUrl(`/product/${product.slug}/`),
    image: product.image || undefined,
    noindex: false,
  }
}

const NOT_FOUND = {
  title: `Page not found${SUFFIX}`,
  heading: 'Page not found',
  description: DEFAULT_DESCRIPTION,
  canonical: null,
  noindex: true,
}

// `path` is the app's normalized route ("/", "/shop/", "/product/<slug>/"…, always ending in "/").
// For product pages pass the product when it is known.
export function seoForPath(path, lang = 'en', { product } = {}) {
  const page = STATIC_PAGES[path]
  if (page) {
    const base = page.en
    const localized = lang === 'al' && page.al ? page.al : {}
    return {
      title: localized.title || base.title,
      heading: base.heading || plainText(base.title.replace(SUFFIX, '')),
      description: localized.description || base.description,
      canonical: absoluteUrl(page.canonical || path),
      noindex: Boolean(page.noindex),
    }
  }

  const parts = path.split('/').filter(Boolean)

  if (parts[0] === 'product-category' && parts.length === 2 && SHOP_CATEGORY_SEO[parts[1]]) {
    const [en, al] = SHOP_CATEGORY_SEO[parts[1]]
    const label = lang === 'al' ? al : en
    return {
      title: `${label}${SUFFIX}`,
      heading: en,
      description: `${en} from C.C.S Albania: browse products, compare specifications and ask for a quote.`,
      canonical: absoluteUrl(path),
      noindex: false,
    }
  }

  if (parts[0] === 'product' && parts.length === 2) {
    if (product) return productSeo(product)
    // Product not loaded yet: keep the canonical pointing at this URL.
    return { ...NOT_FOUND, title: `Product${SUFFIX}`, heading: 'Product', canonical: absoluteUrl(path), noindex: false }
  }

  return NOT_FOUND
}

export const NOT_FOUND_SEO = NOT_FOUND
