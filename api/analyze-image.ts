import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: {
    imageBase64?: string;
    mimeType?: string;
    notes?: string;
    unitSystem?: 'imperial' | 'metric';
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const ALLOWED_SLUGS = [
  'concrete-slab',
  'rebar-grid',
  'brick-block',
  'gravel-mulch',
  'topsoil-sod',
  'asphalt',
  'stair-stringer',
  'roof-pitch',
  'deck-boards',
  'fence-post',
  'board-feet',
  'drywall',
  'tile-grout',
  'paint-coverage',
  'cubic-yards',
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    const { imageBase64, mimeType, notes, unitSystem } = req.body ?? {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'An image upload is required.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Vercel Environment Variables.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'quantifybuilt-web' } },
    });

    const safeMime =
      mimeType && ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType)
        ? mimeType
        : 'image/jpeg';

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
    res.status(200).json({ analysis: parsed, model: 'gemini-helium' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to analyze uploaded photo.';
    console.error('/api/analyze-image error:', err);
    const status =
      message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
        ? 403
        : 500;
    res.status(status).json({ error: message });
  }
}
