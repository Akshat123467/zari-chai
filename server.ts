import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_CALCULATORS, HUBS, getCalculator, getHub } from './src/lib/calculators.ts';
import { ALL_PRESETS, getPreset } from './src/lib/presets.ts';
import { getRouteSeo } from './src/lib/seo.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL?.trim(),
    process.env.SITE_URL?.trim(),
    process.env.APP_URL?.trim(),
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const normalized = raw.startsWith('http') ? raw : `https://${raw}`;
      const u = new URL(normalized);
      if ((u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.')) {
        return normalized.replace(/\/+$/, '');
      }
    } catch {
      // ignore invalid URL
    }
  }
  return 'https://quantifybuilt.vercel.app';
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_CHAT_MODELS = new Set(['gemini-helium', 'gemini-3.5-flash-lite']);
const ALLOWED_SLUGS = ALL_CALCULATORS.map((c) => c.slug);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildSsrHeadTags(pathname: string, siteUrl: string): string {
  const seo = getRouteSeo(pathname, siteUrl);
  const canonicalUrl = `${siteUrl}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`;
  const jsonLdBlocks = seo.schemas
    .map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`)
    .join('\n    ');

  return `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    ${jsonLdBlocks}`;
}

function injectSeoIntoHtml(html: string, pathname: string, siteUrl: string): string {
  const seo = getRouteSeo(pathname, siteUrl);
  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const safeOgImage = escapeHtml(`${siteUrl}/og-image.jpg`);

  const cleaned = html
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/gi, '')
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/gi, '')
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${safeOgImage}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${safeOgImage}" />`);

  const tags = buildSsrHeadTags(pathname, siteUrl);
  return cleaned.includes('<!--SSR_HEAD_TAGS-->')
    ? cleaned.replace('<!--SSR_HEAD_TAGS-->', tags)
    : cleaned.replace('</head>', `    ${tags}\n  </head>`);
}

function isKnownPageRoute(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return true;
  if (
    ['presets', 'takeoff-list', 'photo-takeoff', 'about', 'contact', 'privacy-policy', 'terms'].includes(parts[0]) &&
    parts.length === 1
  ) {
    return true;
  }
  if (parts[0] === 'hub' && parts[1] && parts.length === 2) {
    return Boolean(getHub(parts[1]));
  }
  if (parts[0] === 'calculators' && parts[1]) {
    const calc = getCalculator(parts[1]);
    if (!calc) return false;
    if (parts.length === 2) return true;
    if (parts.length === 3) return Boolean(getPreset(calc.slug, parts[2]));
    return false;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '12mb' }));

  // Dynamic robots.txt
  app.get('/robots.txt', (_req, res) => {
    const siteUrl = getSiteUrl();
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
    );
  });

  // Dynamic sitemap.xml
  app.get('/sitemap.xml', (_req, res) => {
    const siteUrl = getSiteUrl();
    const today = new Date().toISOString().split('T')[0];
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');

    const urls: Array<{ loc: string; priority: string; freq: string }> = [
      { loc: `${siteUrl}/`, priority: '1.0', freq: 'weekly' },
      { loc: `${siteUrl}/presets`, priority: '0.9', freq: 'weekly' },
      { loc: `${siteUrl}/photo-takeoff`, priority: '0.8', freq: 'monthly' },
      ...HUBS.map((h) => ({ loc: `${siteUrl}/hub/${h.slug}`, priority: '0.9', freq: 'weekly' })),
      ...ALL_CALCULATORS.map((c) => ({ loc: `${siteUrl}/calculators/${c.slug}`, priority: '0.9', freq: 'weekly' })),
      ...ALL_PRESETS.map((p) => ({
        loc: `${siteUrl}/calculators/${p.slug}/${p.presetId}`,
        priority: '0.7',
        freq: 'monthly',
      })),
      { loc: `${siteUrl}/about`, priority: '0.4', freq: 'yearly' },
      { loc: `${siteUrl}/contact`, priority: '0.4', freq: 'yearly' },
      { loc: `${siteUrl}/privacy-policy`, priority: '0.3', freq: 'yearly' },
      { loc: `${siteUrl}/terms`, priority: '0.3', freq: 'yearly' },
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  });

  // Gemini Multi-Turn Construction Estimator Chatbot
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, model, contextSummary } = req.body as {
        messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
        model?: string;
        contextSummary?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const selectedModel = model && ALLOWED_CHAT_MODELS.has(model) ? model : 'gemini-helium';

      const systemInstruction = `You are a practical, experienced Senior Construction Estimator and Jobsite Material Planner for QuantifyBuilt.
Answer clearly, concisely, and directly for contractors, DIY builders, and project managers.
- Give exact formulas, bag yields, spacing guidelines, and realistic waste-factor advice (5%-15%).
- Respect the user's active unit system (Imperial US vs Metric Global).
- Remind users to verify structural dimensions, soil bearing, and local building codes (IRC/IBC/regional) with a licensed engineer or inspector when appropriate.
- Keep responses well-structured with crisp bullets or short paragraphs (under 220 words unless detailed breakdown is requested).
- Do not invent fake supplier prices as fixed facts; label cost figures as rough planning ranges.
${contextSummary ? `\nActive Calculator Context:\n${contextSummary}` : ''}`;

      const inputSteps = messages.slice(-16).map((msg) => ({
        type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: String(msg.text || '').slice(0, 4000) }],
      }));

      const interaction = await ai.interactions.create({
        model: selectedModel,
        input: inputSteps,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response received from estimator assistant.' });
        return;
      }

      res.json({ reply, model: selectedModel });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach estimator assistant.';
      console.error('/api/chat error:', err);
      const status = message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
        ? 403
        : 500;
      res.status(status).json({ error: message });
    }
  });

  // Gemini Jobsite Photo Takeoff Analyzer
  app.post('/api/analyze-image', async (req, res) => {
    try {
      const { imageBase64, mimeType, notes, unitSystem } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        notes?: string;
        unitSystem?: 'imperial' | 'metric';
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'An image upload is required.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const safeMime =
        mimeType && ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType)
          ? mimeType
          : 'image/jpeg';

      // Strip data URL prefix if accidentally sent
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

      const prompt = `Analyze this construction jobsite, architectural sketch, room, slab, driveway, deck, roof, fence, or renovation photo.
Respond in strict JSON matching the requested schema.
Use ${unitSystem === 'metric' ? 'Metric (meters, cm, m², m³, 50kg bags, tonnes)' : 'Imperial (feet, inches, sq ft, cu yd, 60lb/80lb bags, US tons)'} units.
Choose recommendedCalculator strictly from this list: ${ALLOWED_SLUGS.join(', ')}.
Include realistic material takeoff checklist items, practical waste factor %, and surface/site preparation observations.
Never fabricate exact tape measurements you cannot see—explicitly note visual estimation assumptions in siteObservations.
${notes ? `User notes: ${String(notes).slice(0, 600)}` : ''}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        system_instruction:
          'You are a senior construction estimator performing visual site triage from uploaded jobsite photos and sketches. Be practical, honest about what can and cannot be measured visually, and map the work cleanly to the most relevant calculator.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              projectTitle: { type: 'string' },
              summary: { type: 'string' },
              recommendedCalculator: { type: 'string', enum: ALLOWED_SLUGS },
              recommendedReason: { type: 'string' },
              suggestedWastePct: { type: 'integer' },
              materialChecklist: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    item: { type: 'string' },
                    specification: { type: 'string' },
                  },
                  required: ['item', 'specification'],
                },
              },
              siteObservations: {
                type: 'array',
                items: { type: 'string' },
              },
              nextSteps: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'projectTitle',
              'summary',
              'recommendedCalculator',
              'recommendedReason',
              'suggestedWastePct',
              'materialChecklist',
              'siteObservations',
              'nextSteps',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Unable to parse image analysis response.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ analysis: parsed, model: 'gemini-helium' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to analyze uploaded photo.';
      console.error('/api/analyze-image error:', err);
      const status = message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
        ? 403
        : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const urlPath = req.originalUrl.split('?')[0];
        if (urlPath.startsWith('/api/')) {
          next();
          return;
        }
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectSeoIntoHtml(template, urlPath, getSiteUrl());
        const status = isKnownPageRoute(urlPath) ? 200 : 404;
        res.status(status).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1y',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const urlPath = req.originalUrl.split('?')[0];
      const template = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf-8');
      const html = injectSeoIntoHtml(template, urlPath, getSiteUrl());
      const status = isKnownPageRoute(urlPath) ? 200 : 404;
      res.status(status).set({ 'Content-Type': 'text/html' }).end(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuantifyBuilt server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
