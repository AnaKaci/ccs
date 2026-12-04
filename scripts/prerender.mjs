#!/usr/bin/env node
/*
 * Writes one HTML file per public page into a built site folder, plus sitemap.xml and robots.txt.
 *
 *   node scripts/prerender.mjs dist-cpanel
 *
 * Why: the app is a single-page React site, so without this every URL returns the same HTML
 * (same title, no canonical, empty page). Google then treats the pages as duplicates of each
 * other. Each generated file has the page's own title, description, canonical URL and a short
 * text version of the page; React replaces that text as soon as it starts.
 *
 * Output (for a site built with base "/"):
 *   index.html                    home page
 *   <page>/index.html             fixed pages, shop categories and every product
 *   app-shell.html                bare app page (no canonical) used by the server for products added
 *                                 after the last deploy
 *   app-404.php                   sends app-shell.html with a 404 status, for unknown URLs
 *   sitemap.xml, robots.txt
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = join(dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..')
const outDir = resolve(process.argv[2] || 'dist-cpanel')

const { SITE_URL, SITE_NAME, STATIC_PAGES, SHOP_CATEGORY_SEO, seoForPath, productSeo, plainText, absoluteUrl } = await import(
  pathToFileURL(join(ROOT, 'src', 'seo.js')).href
)

const STORE_PRODUCTS = `${SITE_URL}/wp-json/wc/store/v1/products`

// Sharper copies of some store photos ship with the site (see scripts/product-images.py).
const IMAGE_OVERRIDES = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'productImageOverrides.json'), 'utf8'))
const betterImage = (src) => (IMAGE_OVERRIDES[src] ? absoluteUrl(IMAGE_OVERRIDES[src]) : src)

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

async function fetchLiveProducts() {
  const products = []
  for (let page = 1; page <= 20; page += 1) {
    const response = await fetch(`${STORE_PRODUCTS}?per_page=100&page=${page}&orderby=menu_order&order=asc`)
    if (!response.ok) throw new Error(`Store API answered ${response.status}`)
    const items = await response.json()
    products.push(...items)
    const totalPages = Number(response.headers.get('x-wp-totalpages') || 1)
    if (page >= totalPages || !items.length) break
  }
  return products
    .filter((item) => item.type !== 'variation' && item.slug)
    .map((item) => {
      const minor = Number(item.prices?.currency_minor_unit || 0)
      const amount = Number(item.prices?.price || 0) / 10 ** minor
      return {
        slug: item.slug,
        name: plainText(item.name),
        brand: plainText(item.brands?.[0]?.name || ''),
        description: plainText(item.short_description) || plainText(item.description),
        image: betterImage(item.images?.[0]?.src || ''),
        price: amount > 0 ? amount : 0,
        currency: item.prices?.currency_code || 'ALL',
        inStock: item.is_in_stock !== false,
        sku: item.sku || '',
      }
    })
}

async function loadProducts() {
  try {
    const live = await fetchLiveProducts()
    if (live.length) {
      console.log(`  ${live.length} products from the live WooCommerce store`)
      return live
    }
  } catch (error) {
    console.warn(`  ! Live products unavailable (${error.message}); using the bundled catalogue.`)
  }
  const { CSV_PRODUCTS } = await import(pathToFileURL(join(ROOT, 'src', 'data', 'catalog.js')).href)
  return CSV_PRODUCTS.map((item) => ({
    slug: item.slug,
    name: plainText(item.name),
    brand: plainText(item.brand),
    description: plainText(item.description),
    image: betterImage(item.image || ''),
    price: Number(item.price) || 0,
    currency: 'ALL',
    inStock: item.inStock !== false,
    sku: item.sku || '',
  }))
}

const MAIN_LINKS = [
  ['/', 'Home'],
  ['/network-security/', 'Network & Security'],
  ['/servers-storage/', 'Servers & Storage'],
  ['/infrastructure/', 'Infrastructure'],
  ['/support/', 'Technical Support'],
  ['/gis/', 'GIS Services'],
  ['/case-studies/', 'Case Studies'],
  ['/shop/', 'Shop'],
  ['/products-hp/', 'HP'],
  ['/hp-poly/', 'HP Poly'],
  ['/fortinet/', 'Fortinet'],
  ['/cisco/', 'Cisco'],
]

const formatPrice = (amount) => `${Math.round(amount).toLocaleString('en-US').replace(/,/g, ' ')} L`

function linkList(links) {
  return `<ul>${links.map(([href, label]) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`).join('')}</ul>`
}

function pageBody(seo, extra = '') {
  // Text version of the page for crawlers. Visually hidden so visitors never see it flash before
  // React replaces it (React renders the same content a moment later).
  return `<main style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0">
<h1>${escapeHtml(seo.heading)}</h1>
${seo.description ? `<p>${escapeHtml(seo.description)}</p>` : ''}
${extra}
<nav aria-label="${escapeHtml(SITE_NAME)}">${linkList(MAIN_LINKS)}</nav>
</main>`
}

function headTags(seo, jsonLd) {
  const tags = [
    seo.canonical ? `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />` : '',
    seo.noindex ? '<meta name="robots" content="noindex, follow" />' : '',
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:type" content="${seo.canonical?.includes('/product/') ? 'product' : 'website'}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    seo.canonical ? `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />` : '',
    seo.image ? `<meta property="og:image" content="${escapeHtml(seo.image)}" />` : '',
    jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ]
  return tags.filter(Boolean).join('\n    ')
}

function render(template, seo, { body = '', jsonLd } = {}) {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${escapeHtml(seo.description)}" />`)
  html = html.replace(/(<title>[\s\S]*?<\/title>)/, `$1\n    ${headTags(seo, jsonLd)}`)
  return html.replace(/<div id="root"><\/div>/, `<div id="root">${body}</div>`)
}

function writePage(path, html) {
  const file = path === '/' ? join(outDir, 'index.html') : join(outDir, ...path.split('/').filter(Boolean), 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

function productJsonLd(product, seo) {
  // Google rejects Product markup that has no offers, review or aggregateRating, and we have no
  // reviews. Price-on-request products therefore get breadcrumbs instead of Product markup.
  if (!product.price) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop/` },
        { '@type': 'ListItem', position: 3, name: product.name, item: seo.canonical },
      ],
    }
  }
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: seo.description,
    url: seo.canonical,
  }
  if (product.image) data.image = product.image
  if (product.sku) data.sku = product.sku
  if (product.brand) data.brand = { '@type': 'Brand', name: product.brand }
  data.offers = {
    '@type': 'Offer',
    price: product.price,
    priceCurrency: product.currency,
    availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    url: seo.canonical,
  }
  return data
}

async function main() {
  const template = readFileSync(join(outDir, 'index.html'), 'utf8')
  if (!template.includes('<div id="root"></div>')) throw new Error(`${outDir}/index.html is not a fresh build (root is not empty).`)
  if (!/src="\/assets\//.test(template)) throw new Error('Pre-rendering needs a build with base "/" (scripts load from /assets/).')

  console.log('• Pre-rendering pages for search engines…')
  const products = await loadProducts()
  const productLinks = products.map((product) => [`/product/${product.slug}/`, product.name])
  const sitemap = []

  // Bare shell first, from the untouched template.
  writeFileSync(
    join(outDir, 'app-shell.html'),
    template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(SITE_NAME)}</title>`),
  )

  // The server sends unknown addresses here: a real 404 status with the app's "page not found" page.
  // (The host ignores ErrorDocument in .htaccess, so PHP sets the status.)
  writeFileSync(
    join(outDir, 'app-404.php'),
    `<?php
http_response_code(404);
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache, must-revalidate');
readfile(__DIR__ . '/app-shell.html');
`,
  )

  for (const path of Object.keys(STATIC_PAGES)) {
    const seo = seoForPath(path, 'en')
    const extra = path === '/shop/' || path === '/products/' ? `<h2>Products</h2>${linkList(productLinks)}` : ''
    writePage(path, render(template, seo, { body: pageBody(seo, extra) }))
    if (!seo.noindex && seo.canonical === absoluteUrl(path)) sitemap.push(seo.canonical)
  }

  for (const key of Object.keys(SHOP_CATEGORY_SEO)) {
    const path = `/product-category/${key}/`
    const seo = seoForPath(path, 'en')
    writePage(path, render(template, seo, { body: pageBody(seo, `<p><a href="/shop/">All products</a></p>`) }))
    sitemap.push(seo.canonical)
  }

  for (const product of products) {
    const seo = productSeo(product)
    const facts = [
      product.brand ? `<p>Brand: ${escapeHtml(product.brand)}</p>` : '',
      product.price ? `<p>Price: ${escapeHtml(formatPrice(product.price))}</p>` : '<p>Price on request.</p>',
      product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="480" style="max-width:100%;height:auto" />` : '',
      product.description ? `<p>${escapeHtml(product.description)}</p>` : '',
      '<p><a href="/shop/">Back to the shop</a></p>',
    ].join('\n')
    writePage(`/product/${product.slug}/`, render(template, seo, { body: pageBody({ ...seo, description: '' }, facts), jsonLd: productJsonLd(product, seo) }))
    sitemap.push(seo.canonical)
  }

  writeFileSync(
    join(outDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((url) => `  <url><loc>${escapeHtml(url)}</loc></url>`).join('\n')}
</urlset>
`,
  )

  writeFileSync(
    join(outDir, 'robots.txt'),
    `User-agent: *
Disallow: /wp-admin/
Allow: /wp-admin/admin-ajax.php
Disallow: /*?add-to-cart=
Disallow: /*?*add-to-cart=

Sitemap: ${SITE_URL}/sitemap.xml
`,
  )

  console.log(`  ${sitemap.length} URLs in sitemap.xml; ${Object.keys(STATIC_PAGES).length} pages, ${Object.keys(SHOP_CATEGORY_SEO).length} categories, ${products.length} products written.`)
}

main().catch((error) => {
  console.error(`\n✖ Pre-render failed: ${error.message}`)
  process.exit(1)
})
