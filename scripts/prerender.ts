import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_CALCULATORS, HUBS } from '../src/lib/calculators.ts';
import { ALL_PRESETS } from '../src/lib/presets.ts';
import { getRouteSeo } from '../src/lib/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function isValidHttpDomain(raw: string): boolean {
  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}

function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL?.trim(),
    process.env.SITE_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim(),
  ];
  for (const raw of candidates) {
    if (raw && isValidHttpDomain(raw)) {
      return (raw.startsWith('http') ? raw : `https://${raw}`).replace(/\/+$/, '');
    }
  }
  return 'https://quantifybuilt.vercel.app';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectSeo(template: string, pathname: string, siteUrl: string, noindex = false): string {
  const seo = getRouteSeo(pathname, siteUrl);
  const safeTitle = escapeHtml(noindex ? 'Page Not Found | QuantifyBuilt' : seo.title);
  const safeDesc = escapeHtml(
    noindex
      ? 'The requested construction calculator or project guide could not be found. Browse all 15 free tools on QuantifyBuilt.'
      : seo.description
  );
  const safeOgImage = escapeHtml(`${siteUrl}/og-image.jpg`);
  const canonicalUrl = `${siteUrl}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`;
  const jsonLdBlocks = noindex
    ? ''
    : seo.schemas
        .map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`)
        .join('\n    ');

  const ssrHeadTags = noindex
    ? ''
    : `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />\n    ${jsonLdBlocks}`;

  let html = template
    .replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${safeOgImage}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${safeOgImage}" />`);

  if (noindex) {
    html = html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      '<meta name="robots" content="noindex, follow" />'
    );
  }

  return html.replace('<!--SSR_HEAD_TAGS-->', ssrHeadTags);
}

function main() {
  const templatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found — run vite build first.');
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const siteUrl = getSiteUrl();
  const today = new Date().toISOString().split('T')[0];

  const sitemapUrls: Array<{ loc: string; priority: string; freq: string; path: string }> = [
    { path: '/', loc: `${siteUrl}/`, priority: '1.0', freq: 'weekly' },
    { path: '/presets', loc: `${siteUrl}/presets`, priority: '0.9', freq: 'weekly' },
    { path: '/photo-takeoff', loc: `${siteUrl}/photo-takeoff`, priority: '0.8', freq: 'monthly' },
    ...HUBS.map((h) => ({
      path: `/hub/${h.slug}`,
      loc: `${siteUrl}/hub/${h.slug}`,
      priority: '0.9',
      freq: 'weekly',
    })),
    ...ALL_CALCULATORS.map((c) => ({
      path: `/calculators/${c.slug}`,
      loc: `${siteUrl}/calculators/${c.slug}`,
      priority: '0.9',
      freq: 'weekly',
    })),
    ...ALL_PRESETS.map((p) => ({
      path: `/calculators/${p.slug}/${p.presetId}`,
      loc: `${siteUrl}/calculators/${p.slug}/${p.presetId}`,
      priority: '0.7',
      freq: 'monthly',
    })),
    { path: '/about', loc: `${siteUrl}/about`, priority: '0.4', freq: 'yearly' },
    { path: '/contact', loc: `${siteUrl}/contact`, priority: '0.4', freq: 'yearly' },
    { path: '/privacy-policy', loc: `${siteUrl}/privacy-policy`, priority: '0.3', freq: 'yearly' },
    { path: '/terms', loc: `${siteUrl}/terms`, priority: '0.3', freq: 'yearly' },
  ];

  // Also prerender /takeoff-list so direct hits return 200 with tailored metadata
  const allPrerenderPaths = [...sitemapUrls.map((u) => u.path), '/takeoff-list'];

  for (const routePath of allPrerenderPaths) {
    const html = injectSeo(template, routePath, siteUrl);
    if (routePath === '/') {
      fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf-8');
    } else {
      const outDir = path.join(distDir, ...routePath.split('/').filter(Boolean));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
    }
  }

  // Real 404.html served by Vercel with HTTP 404 status for unknown URLs
  fs.writeFileSync(path.join(distDir, '404.html'), injectSeo(template, '/404', siteUrl, true), 'utf-8');

  // Fresh sitemap.xml & robots.txt written into dist/
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf-8');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robots, 'utf-8');

  // Keep public/ copies synced for git commits / local checks
  fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), xml, 'utf-8');
  fs.writeFileSync(path.join(rootDir, 'public', 'robots.txt'), robots, 'utf-8');

  console.log(
    `Prerendered ${allPrerenderPaths.length} SEO HTML pages + 404.html + sitemap.xml (${sitemapUrls.length} URLs) for ${siteUrl}`
  );
}

main();
