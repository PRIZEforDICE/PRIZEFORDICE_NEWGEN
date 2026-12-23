import express from 'express';
import type { Express, Request, Response, NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';

type BlogLang = 'th' | 'en' | 'zh' | 'ja' | 'ko';

const SUPPORTED_LANGS = new Set<BlogLang>(['th', 'en', 'zh', 'ja', 'ko']);

const LANG_LABELS: Record<BlogLang, string> = {
  th: 'Thai',
  en: 'English',
  zh: 'Simplified Chinese',
  ja: 'Japanese',
  ko: 'Korean',
};

const SYSTEM_INSTRUCTION = `You are the senior editorial translator for "PRIZE FOR DICE | BLOG", an independent T-POP editorial publication dedicated to the 10-member Thai boy group DICE (under SONRAY MUSIC) and their fandom PRIZE.

Rules (STRICT):
1. Preserve all brand terms, member names, song titles, and fandom names verbatim in their official spelling:
   DICE, PRIZE, PRIZE FOR DICE, SONRAY MUSIC, T-POP, Min, Alex, Jay, Apo, Jisung, Obo, Cheese, Maddoc, Otto, Frame, DICETUBE, #DICESCHEDULE, 7 8 9 LET'S ROLL, Mona Lisa, TRAP U, Yes Man, Ohh!, Hey! I Like You, Bang!, Why? Why? Why?.
2. Preserve all Markdown structural prefixes (##, ###, >, -, 1., [center], [right], ---), inline formatting (**bold**, *italic*, ~~strike~~), image markdown ![alt](url), and links [text](url) with exact URLs unchanged.
3. Preserve line breaks and paragraph spacing exactly.
4. Use a refined, contemporary music-magazine editorial tone in the target language.
5. Return ONLY valid JSON matching the requested schema.`;

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 40;
const ipHits = new Map<string, number[]>();

function checkTranslateRateLimit(req: Request): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(fwd) ? fwd[0] : (fwd || req.socket?.remoteAddress || 'local');
  const ip = String(rawIp).split(',')[0].trim() || 'local';
  const now = Date.now();
  const list = (ipHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, list);
    return false;
  }
  list.push(now);
  ipHits.set(ip, list);
  return true;
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableUpstreamError(err: unknown): boolean {
  const e = err as { status?: number; code?: number; message?: string };
  const status = Number(e?.status ?? e?.code ?? 0);
  if (status === 429 || status === 500 || status === 503 || status === 504) return true;
  const msg = String(e?.message || '').toLowerCase();
  return /429|500|503|504|rate limit|overloaded|unavailable|timeout/.test(msg);
}

async function runTranslationCall(
  ai: GoogleGenAI,
  input: string,
  schema: Record<string, unknown>
): Promise<string> {
  const primaryPayload: Record<string, unknown> = {
    model: 'gemini-4-hydrogen',
    input,
    system_instruction: SYSTEM_INSTRUCTION,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    store: false,
  };

  try {
    const res = await (ai as unknown as {
      interactions: { create: (p: Record<string, unknown>) => Promise<{ output_text?: string }> };
    }).interactions.create(primaryPayload);
    if (res?.output_text && res.output_text.trim()) {
      return res.output_text.trim();
    }
    throw new Error('EMPTY_MODEL_OUTPUT');
  } catch (err) {
    if (!isRetryableUpstreamError(err) && String((err as Error)?.message) !== 'EMPTY_MODEL_OUTPUT') {
      throw err;
    }
    const fallbackPayload: Record<string, unknown> = {
      model: 'gemini-3.5-flash-lite',
      input,
      system_instruction: SYSTEM_INSTRUCTION,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    };
    const res = await (ai as unknown as {
      interactions: { create: (p: Record<string, unknown>) => Promise<{ output_text?: string }> };
    }).interactions.create(fallbackPayload);
    if (!res?.output_text || !res.output_text.trim()) {
      throw new Error('EMPTY_FALLBACK_OUTPUT');
    }
    return res.output_text.trim();
  }
}

function normalizeLang(value: unknown): BlogLang | null {
  const clean = String(value || '').trim().toLowerCase() as BlogLang;
  return SUPPORTED_LANGS.has(clean) ? clean : null;
}

export function registerBlogTestRoutes(app: Express): void {
  const router = express.Router();

  router.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  router.use(express.json({ limit: '256kb' }));

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'blog-test-translate',
      translationConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      supportedLanguages: Array.from(SUPPORTED_LANGS),
    });
  });

  router.post('/translate', async (req: Request, res: Response) => {
    if (!checkTranslateRateLimit(req)) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many translation requests. Please retry shortly.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'TRANSLATION_NOT_CONFIGURED',
        message: 'Server-side GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const targetLang = normalizeLang(req.body?.targetLang);
    if (!targetLang) {
      res.status(400).json({ error: 'INVALID_TARGET_LANG', message: 'targetLang must be one of th, en, zh, ja, ko.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.slice(0, 500) : '';
    const excerpt = typeof req.body?.excerpt === 'string' ? req.body.excerpt.slice(0, 1200) : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.slice(0, 24000) : '';
    const originalText = typeof req.body?.text === 'string' ? req.body.text.slice(0, 24000) : '';

    if (!title && !excerpt && !body && !originalText) {
      res.status(400).json({ error: 'EMPTY_PAYLOAD', message: 'Provide text or article fields to translate.' });
      return;
    }

    try {
      if (originalText && !title && !excerpt && !body) {
        const schema = {
          type: 'object',
          properties: {
            text: { type: 'string' },
          },
          required: ['text'],
        };
        const prompt = `Translate the following editorial text into ${LANG_LABELS[targetLang]} (${targetLang}).\n\n${originalText}`;
        const raw = await runTranslationCall(ai, prompt, schema);
        const parsed = JSON.parse(raw) as { text?: string };
        res.json({ ok: true, targetLang, text: parsed.text || originalText });
        return;
      }

      const schema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          excerpt: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['title', 'excerpt', 'body'],
      };
      const payload = JSON.stringify({ title, excerpt, body });
      const prompt = `Translate every field in this JSON object into ${LANG_LABELS[targetLang]} (${targetLang}), keeping Markdown structure and URLs intact:\n\n${payload}`;
      const raw = await runTranslationCall(ai, prompt, schema);
      const parsed = JSON.parse(raw) as { title?: string; excerpt?: string; body?: string };
      res.json({
        ok: true,
        targetLang,
        title: parsed.title ?? title,
        excerpt: parsed.excerpt ?? excerpt,
        body: parsed.body ?? body,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Translation failed';
      res.status(502).json({ error: 'TRANSLATION_FAILED', message: msg.slice(0, 240) });
    }
  });

  router.post('/translate-batch', async (req: Request, res: Response) => {
    if (!checkTranslateRateLimit(req)) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many translation requests. Please retry shortly.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'TRANSLATION_NOT_CONFIGURED',
        message: 'Server-side GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const targetLang = normalizeLang(req.body?.targetLang);
    if (!targetLang) {
      res.status(400).json({ error: 'INVALID_TARGET_LANG', message: 'targetLang must be one of th, en, zh, ja, ko.' });
      return;
    }

    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0 || items.length > 12) {
      res.status(400).json({ error: 'INVALID_BATCH_SIZE', message: 'items must contain between 1 and 12 entries.' });
      return;
    }

    const sanitized = items.map((item: unknown, index: number) => {
      const row = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        id: String(row.id ?? index).slice(0, 80),
        title: typeof row.title === 'string' ? row.title.slice(0, 400) : '',
        excerpt: typeof row.excerpt === 'string' ? row.excerpt.slice(0, 800) : '',
      };
    });

    try {
      const schema = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                excerpt: { type: 'string' },
              },
              required: ['id', 'title', 'excerpt'],
            },
          },
        },
        required: ['items'],
      };
      const prompt = `Translate the title and excerpt of every item into ${LANG_LABELS[targetLang]} (${targetLang}), keeping each id unchanged:\n\n${JSON.stringify({ items: sanitized })}`;
      const raw = await runTranslationCall(ai, prompt, schema);
      const parsed = JSON.parse(raw) as { items?: Array<{ id: string; title: string; excerpt: string }> };
      res.json({ ok: true, targetLang, items: parsed.items || sanitized });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch translation failed';
      res.status(502).json({ error: 'TRANSLATION_FAILED', message: msg.slice(0, 240) });
    }
  });

  app.use('/backend/blog-test', router);
}
