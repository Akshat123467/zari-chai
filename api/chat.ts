import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: {
    messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
    model?: string;
    contextSummary?: string;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const ALLOWED_CHAT_MODELS = new Set(['gemini-helium', 'gemini-3.5-flash-lite']);

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    const { messages, model, contextSummary } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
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

    const selectedModel = model && ALLOWED_CHAT_MODELS.has(model) ? model : 'gemini-helium';

    const systemInstruction = `You are a practical, experienced Senior Construction Estimator and Jobsite Material Planner for QuantifyBuilt.
Answer clearly, concisely, and directly for contractors, DIY builders, and project managers.
- Give exact formulas, bag yields, spacing guidelines, and realistic waste-factor advice (5%-15%).
- Respect the user's active unit system (Imperial US vs Metric Global).
- Remind users to verify structural dimensions, soil bearing, and local building codes (IRC/IBC/regional) with a licensed engineer or inspector when appropriate.
- Keep responses well-structured with crisp bullets or short paragraphs (under 220 words unless detailed breakdown is requested).
- Do not invent fake supplier prices as fixed facts; label cost figures as rough planning ranges.
${contextSummary ? `\nActive Calculator Context:\n${String(contextSummary).slice(0, 2000)}` : ''}`;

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

    res.status(200).json({ reply, model: selectedModel });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach estimator assistant.';
    console.error('/api/chat error:', err);
    const status =
      message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
        ? 403
        : 500;
    res.status(status).json({ error: message });
  }
}
