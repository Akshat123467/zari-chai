import { getCalculator, getHub } from './calculators.ts';
import { ALL_PRESETS, computePresetSeoTitle, getPreset } from './presets.ts';
import { convertValuesObject, getFieldDefaults } from './units.ts';

export interface RouteSeoData {
  title: string;
  description: string;
  canonicalPath: string;
  schemas: Record<string, unknown>[];
}

const CTR_CALC_HOOKS: Record<string, string> = {
  'concrete-slab': 'Yards, Bags & Cost',
  'rebar-grid': 'Bars, Linear Ft & Wire',
  'brick-block': 'Bricks, CMU & Mortar',
  'gravel-mulch': 'Tons, Yards & Cost',
  'topsoil-sod': 'Soil Yards & Sod Rolls',
  'asphalt': 'Hot-Mix Tons & Base',
  'stair-stringer': 'Steps, Rise & Run',
  'roof-pitch': 'Rafter & Shingles',
  'deck-boards': 'Boards, Joists & Screws',
  'fence-post': 'Posts, Rails & Pickets',
  'board-feet': 'BF, m³ & Lumber Cost',
  'drywall': 'Sheets, Mud & Screws',
  'tile-grout': 'Boxes, Grout & Mortar',
  'paint-coverage': 'Gallons, Liters & Primer',
  'cubic-yards': 'yd³, m³ & Tonnage',
};

function trimOnWord(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 90 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,.;:\s]+$/, '')}.`;
}

function fitTitle(candidates: string[], max = 60): string {
  for (const c of candidates) {
    if (c.length <= max) return c;
  }
  return trimOnWord(candidates[candidates.length - 1], max).replace(/\.$/, '');
}

export function getRouteSeo(pathname: string, siteUrl: string): RouteSeoData {
  const cleanUrl = siteUrl.replace(/\/+$/, '');
  const year = new Date().getFullYear();

  const parts = pathname.split('/').filter(Boolean);

  if (parts.length === 0) {
    const desc = trimOnWord(
      `Calculate concrete yards, rebar, brick, gravel, stairs, roof pitch, deck boards, drywall, tile & paint in seconds. ${ALL_PRESETS.length} free presets + live 2D blueprints.`,
      158
    );
    return {
      title: `QuantifyBuilt – 15 Free Construction Calculators`,
      description: desc,
      canonicalPath: '/',
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'QuantifyBuilt',
          alternateName: 'QuantifyBuilt Construction Calculators',
          url: `${cleanUrl}/`,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'QuantifyBuilt',
          url: `${cleanUrl}/`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'All',
          image: `${cleanUrl}/og-image.jpg`,
          description: desc,
          featureList: [
            '15 construction & material takeoff calculators',
            `${ALL_PRESETS.length} pre-filled Imperial & Metric dimension guides`,
            'Live 2D SVG blueprint diagrams',
            'Instant waste factor selector (0% to 15%)',
            'Printable takeoff sheets & CSV export',
          ],
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
      ],
    };
  }

  if (parts[0] === 'hub' && parts[1]) {
    const hub = getHub(parts[1]);
    if (hub) {
      return {
        title: fitTitle([
          `${hub.name} Calculators (${year}) | QuantifyBuilt`,
          `${hub.shortName} Calculators (${year}) | QuantifyBuilt`,
          `${hub.shortName} Material Estimators (${year})`,
        ]),
        description: trimOnWord(
          `${hub.description} Includes instant waste toggles, live 2D SVG blueprints, Imperial/Metric switching, and free CSV takeoff export.`,
          158
        ),
        canonicalPath: `/hub/${hub.slug}`,
        schemas: [
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
              { '@type': 'ListItem', position: 2, name: hub.name, item: `${cleanUrl}/hub/${hub.slug}` },
            ],
          },
        ],
      };
    }
  }

  if (parts[0] === 'calculators' && parts[1]) {
    const calc = getCalculator(parts[1]);
    if (calc) {
      const hub = getHub(calc.hub);
      const preset = parts[2] ? getPreset(calc.slug, parts[2]) : undefined;

      if (preset) {
        const title = computePresetSeoTitle(preset);
        const targetUnit = preset.defaultUnit ?? 'imperial';
        const baseImperial = { ...getFieldDefaults(calc.fields), ...preset.imperialValues };
        const defaultVals =
          targetUnit === 'metric'
            ? convertValuesObject(baseImperial, calc.fields, 'imperial', 'metric')
            : baseImperial;
        const waste = preset.wastePct ?? calc.defaultWaste;
        const res = calc.calculate(defaultVals, targetUnit, waste);

        const topMetrics = res.metrics
          .slice(0, 2)
          .map((m) => `${m.label}: ${m.value}`)
          .join(', ');
        const wasteNote = calc.supportsWaste && waste > 0 ? ` incl. ${waste}% waste` : '';
        const description = trimOnWord(
          `${preset.label} estimate: ${res.headlineValue} ${res.headlineUnit}${wasteNote}${topMetrics ? ` (${topMetrics})` : ''}. Adjust sizes, toggle Metric & export CSV free.`,
          158
        );

        return {
          title,
          description,
          canonicalPath: `/calculators/${calc.slug}/${preset.presetId}`,
          schemas: [
            {
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: preset.seoHeading,
              url: `${cleanUrl}/calculators/${calc.slug}/${preset.presetId}`,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'All',
              image: `${cleanUrl}/og-image.jpg`,
              description,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: hub?.name ?? 'Calculators',
                  item: `${cleanUrl}/hub/${calc.hub}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: calc.shortName,
                  item: `${cleanUrl}/calculators/${calc.slug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 4,
                  name: preset.label,
                  item: `${cleanUrl}/calculators/${calc.slug}/${preset.presetId}`,
                },
              ],
            },
            {
              '@context': 'https://schema.org',
              '@type': 'HowTo',
              name: `How to calculate ${preset.label}`,
              totalTime: 'PT1M',
              step: calc.formulaEquations.map((eq, i) => ({
                '@type': 'HowToStep',
                position: i + 1,
                name: `Step ${i + 1}`,
                text: eq,
              })),
            },
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: calc.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: { '@type': 'Answer', text: faq.answer },
              })),
            },
          ],
        };
      }

      const hook = CTR_CALC_HOOKS[calc.slug] ?? 'Material & Cost';
      const title = fitTitle([
        `${calc.shortName} Calculator: ${hook} (${year})`,
        `${calc.shortName} Calculator – Free ${year} Estimator`,
        `${calc.shortName} Calculator (${year}) | QuantifyBuilt`,
      ]);
      const description = trimOnWord(
        `Free ${calc.shortName} Calculator: get ${hook.toLowerCase()} with live 2D blueprints, 0–15% waste factor, US/Metric toggle, and instant CSV export.`,
        158
      );

      return {
        title,
        description,
        canonicalPath: `/calculators/${calc.slug}`,
        schemas: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: calc.name,
            url: `${cleanUrl}/calculators/${calc.slug}`,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'All',
            image: `${cleanUrl}/og-image.jpg`,
            description,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: hub?.name ?? 'Calculators',
                item: `${cleanUrl}/hub/${calc.hub}`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: calc.name,
                item: `${cleanUrl}/calculators/${calc.slug}`,
              },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: `How to use the ${calc.shortName} Calculator`,
            totalTime: 'PT1M',
            step: calc.formulaEquations.map((eq, i) => ({
              '@type': 'HowToStep',
              position: i + 1,
              name: `Step ${i + 1}`,
              text: eq,
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: calc.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ],
      };
    }
  }

  const staticMeta: Record<string, { title: string; description: string }> = {
    '/presets': {
      title: `${ALL_PRESETS.length} Construction Size Guides (US & Metric) [${year}]`,
      description: `Browse ${ALL_PRESETS.length} pre-filled concrete slab, driveway, rebar, stair, roof, deck, fence, drywall, tile & paint estimates in US Imperial and Metric sizes.`,
    },
    '/takeoff-list': {
      title: `Project Takeoff Sheet – Print & CSV | QuantifyBuilt`,
      description:
        'Bundle multiple saved material calculations into one printable jobsite takeoff sheet and export a combined CSV for suppliers in seconds.',
    },
    '/photo-takeoff': {
      title: `Jobsite Photo Takeoff Analyzer | QuantifyBuilt`,
      description:
        'Upload a room, slab, driveway, or sketch photo to get an instant material checklist and jump straight into the matching calculator.',
    },
    '/about': {
      title: `About QuantifyBuilt – Construction Calculators`,
      description:
        'See how QuantifyBuilt builds transparent, unit-flexible construction and material takeoff formulas trusted by contractors and DIY builders.',
    },
    '/contact': {
      title: `Contact QuantifyBuilt – Feedback & Requests`,
      description:
        'Send feedback, suggest formula improvements, or request new construction material calculators from the QuantifyBuilt team.',
    },
    '/privacy-policy': {
      title: `Privacy Policy | QuantifyBuilt`,
      description:
        'Read QuantifyBuilt privacy practices, browser local storage usage, analytics transparency, and advertising cookie disclosures.',
    },
    '/terms': {
      title: `Terms of Use & Disclaimer | QuantifyBuilt`,
      description:
        'Review QuantifyBuilt terms of service, material estimation disclaimers, and local building code verification guidelines.',
    },
  };

  const info = staticMeta[pathname] ?? {
    title: `QuantifyBuilt – 15 Free Construction Calculators`,
    description: '15 free construction and material takeoff calculators with live 2D SVG blueprints.',
  };

  return {
    title: info.title,
    description: trimOnWord(info.description, 158),
    canonicalPath: pathname,
    schemas: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'QuantifyBuilt',
        url: `${cleanUrl}${pathname}`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        image: `${cleanUrl}/og-image.jpg`,
        description: trimOnWord(info.description, 158),
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
    ],
  };
}
