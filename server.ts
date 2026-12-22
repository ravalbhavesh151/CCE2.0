import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '2mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 20000 },
});

// Measured live: gemini-3.5-flash-lite ~2.7s vs gemini-helium ~14.1s (5x faster!)
const FAST_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-helium';
const FAST_GEN_CONFIG = { thinking_level: 'minimal' as const };

// In-memory TTL cache to return repeated lookups instantaneously (<5ms)
interface ServerCacheEntry {
  data: unknown;
  expiresAt: number;
}
const responseCache = new Map<string, ServerCacheEntry>();
const MAX_CACHE_ENTRIES = 250;
const CONTENT_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const NEWS_TTL_MS = 1000 * 60 * 20; // 20 minutes

function cacheGet(key: string): unknown | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

function cacheSet(key: string, data: unknown, ttlMs = CONTENT_TTL_MS): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API કી ઉપલબ્ધ નથી. કૃપા કરીને Settings > Secrets માં GEMINI_API_KEY સેટ કરો.',
    });
    return false;
  }
  return true;
}

function extractSources(interaction: unknown): Array<{ url: string; title: string }> {
  const sources: Array<{ url: string; title: string }> = [];
  const seen = new Set<string>();
  const steps =
    (
      interaction as {
        steps?: Array<{
          type?: string;
          content?: Array<{
            type?: string;
            annotations?: Array<{ type?: string; url?: string; title?: string }>;
          }>;
        }>;
      }
    )?.steps ?? [];
  for (const step of steps) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title || ann.url });
            }
          }
        }
      }
    }
  }
  return sources;
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt extracting the outer JSON block if wrapped in brief text
    const startObj = cleaned.indexOf('{');
    const startArr = cleaned.indexOf('[');
    const start = startArr !== -1 && (startObj === -1 || startArr < startObj) ? startArr : startObj;
    const end = start === startArr ? cleaned.lastIndexOf(']') : cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

// Track temporary cooldowns so a quota-exhausted fallback model never masks recoverable errors
const modelCooldownUntil = new Map<string, number>();

function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil.get(model) || 0;
  return Date.now() < until;
}

function recordModelCooldown(model: string, errMsg: string): void {
  if (errMsg.includes('per day') || errMsg.includes('daily')) {
    modelCooldownUntil.set(model, Date.now() + 1000 * 60 * 30); // 30 min cooldown for RPD exhaustion
  } else if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
    modelCooldownUntil.set(model, Date.now() + 1000 * 45); // 45s cooldown for RPM limit
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatUpstreamError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('per day') || msg.includes('daily')) {
    return 'આજના મફત API ક્વોટાની મર્યાદા પૂર્ણ થઈ ગઈ છે. વધુ ઉપયોગ માટે Settings > Secrets માં પેઇડ/બિલિંગ-સક્ષમ API કી પસંદ કરો.';
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return 'ઘણી બધી વિનંતીઓ એકસાથે આવી છે. કૃપા કરીને 10–15 સેકન્ડ પછી ફરી પ્રયાસ કરો.';
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return 'Gemini API કી ચકાસો (Settings > Secrets).';
  }
  if (msg.includes('UPSTREAM_TIMEOUT')) {
    return 'સર્વર જવાબ આપવામાં સમય લાગી રહ્યો છે. કૃપા કરીને ફરી પ્રયાસ કરો.';
  }
  return msg || 'AI સેવામાં અસ્થાયી ખામી આવી છે. ફરી પ્રયાસ કરો.';
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callModelJson<T>(
  model: string,
  prompt: string,
  schema: Record<string, unknown>,
  systemInstruction: string,
  timeoutMs: number
): Promise<T | null> {
  const interaction = await withTimeout(
    ai.interactions.create(
      {
        model,
        input: prompt,
        system_instruction: systemInstruction,
        response_format: { type: 'text', mime_type: 'application/json', schema },
        generation_config: FAST_GEN_CONFIG,
        store: false,
      },
      { maxRetries: 0, timeout: timeoutMs }
    ),
    timeoutMs + 1000
  );
  return safeJsonParse<T | null>(interaction.output_text, null);
}

async function generateJsonWithFallback<T>(
  prompt: string,
  schema: Record<string, unknown>,
  systemInstruction: string
): Promise<T | null> {
  let lastError: unknown = null;

  // Attempt 1 & 2: Prefer gemini-3.5-flash-lite (healthy, fast ~2-6s, high free-tier quota)
  for (let attempt = 0; attempt < 2; attempt++) {
    if (isModelCoolingDown(FAST_MODEL) && attempt === 0) break;
    try {
      const parsed = await callModelJson<T>(FAST_MODEL, prompt, schema, systemInstruction, 20000);
      if (parsed) return parsed;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        if (msg.includes('per day') || msg.includes('daily')) {
          recordModelCooldown(FAST_MODEL, msg);
          break;
        }
        // Short RPM blip: wait briefly and retry once on the same fast model
        if (attempt === 0) {
          await sleep(1200);
          continue;
        }
        recordModelCooldown(FAST_MODEL, msg);
        break;
      }
      if (attempt === 0) {
        await sleep(500);
      }
    }
  }

  // Fallback only if gemini-helium is NOT cooling down (prevents masking errors with exhausted 20 RPD limit!)
  if (!isModelCoolingDown(FALLBACK_MODEL)) {
    try {
      const parsed = await callModelJson<T>(FALLBACK_MODEL, prompt, schema, systemInstruction, 20000);
      if (parsed) return parsed;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      recordModelCooldown(FALLBACK_MODEL, msg);
      if (!lastError) lastError = err;
    }
  }

  if (lastError) throw lastError;
  return null;
}

// Coalesce identical concurrent requests (prevents React StrictMode double-calls from burning quota)
const inFlightMap = new Map<string, Promise<unknown>>();
function runCoalesced<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightMap.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = fn().finally(() => {
    inFlightMap.delete(key);
  });
  inFlightMap.set(key, p);
  return p;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'cce2-ai-api' });
});

// 1. Feynman Teaching (12-step concise Gujarati AI Professor — fast generation)
app.post('/api/ai/feynman', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const subtopics = Array.isArray(req.body?.subtopics) ? req.body.subtopics.slice(0, 15).map(String) : [];
    const textbookHint = String(req.body?.textbookHint || '').slice(0, 300);
    const force = Boolean(req.body?.force);

    if (!topicTitle) {
      res.status(400).json({ error: 'વિષયનું નામ જરૂરી છે.' });
      return;
    }

    const cacheKey = `feynman:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              stepNumber: { type: 'integer' },
              title: { type: 'string' },
              content: { type: 'string' },
              keyTakeaway: { type: 'string' },
            },
            required: ['stepNumber', 'title', 'content', 'keyTakeaway'],
          },
        },
        comparisonHeaders: { type: 'array', items: { type: 'string' } },
        comparisonRows: {
          type: 'array',
          items: {
            type: 'object',
            properties: { aspect: { type: 'string' }, pointA: { type: 'string' }, pointB: { type: 'string' } },
            required: ['aspect', 'pointA', 'pointB'],
          },
        },
        timeline: {
          type: 'array',
          items: {
            type: 'object',
            properties: { period: { type: 'string' }, event: { type: 'string' } },
            required: ['period', 'event'],
          },
        },
        glossary: {
          type: 'array',
          items: {
            type: 'object',
            properties: { term: { type: 'string' }, meaning: { type: 'string' } },
            required: ['term', 'meaning'],
          },
        },
      },
      required: ['summary', 'steps', 'comparisonHeaders', 'comparisonRows', 'timeline', 'glossary'],
    };

    const prompt = `CCE 2.0 AI પ્રોફેસર: "${topicTitle}" (${sectionTitle}; પેટાવિષયો: ${subtopics.join(', ') || topicTitle}; સ્ત્રોત: ${textbookHint}) માટે ટૂંકું ગુજરાતી ફેનમેન શિક્ષણ:
summary (2 વાક્ય), બરાબર 12 પગલાં (1.મૂળભૂત સમજણ 2.રોજિંદા ઉદાહરણ 3.ઐતિહાસિક/સામાજિક સંદર્ભ 4.ઊંડાણપૂર્વક સમજણ 5.પરિભાષા 6.આકૃતિ/નકશા વર્ણન 7.સમયરેખા 8.સરખામણી 9.કારણ-પરિણામ 10.પરીક્ષાલક્ષી મહત્ત્વ 11.સામાન્ય ભૂલો 12.વિશ્લેષણ — દરેક content 1-2 વાક્ય), comparisonHeaders (3), comparisonRows (3), timeline (4), glossary (4). ખોટા NCERT/GCERT પાના નંબર ન લખો.`;

    const parsed = await generateJsonWithFallback(
      prompt,
      schema,
      'Return concise, accurate valid JSON in Gujarati. Keep each field brief (1-2 sentences) for ultra-fast loading.'
    );
    if (!parsed) {
      res.status(502).json({ error: 'AI જવાબ યોગ્ય JSON ફોર્મેટમાં મળ્યો નથી.' });
      return;
    }
    cacheSet(cacheKey, parsed);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 2. Interactive Mind Map JSON (fast minimal thinking)
app.post('/api/ai/mindmap', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const subtopics = Array.isArray(req.body?.subtopics) ? req.body.subtopics.slice(0, 15).map(String) : [];
    const force = Boolean(req.body?.force);

    const cacheKey = `mindmap:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'object',
      properties: {
        id: { type: 'string' },
        label: { type: 'string' },
        summary: { type: 'string' },
        children: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              summary: { type: 'string' },
              children: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    summary: { type: 'string' },
                  },
                  required: ['id', 'label', 'summary'],
                },
              },
            },
            required: ['id', 'label', 'summary', 'children'],
          },
        },
      },
      required: ['id', 'label', 'summary', 'children'],
    };

    const prompt = `CCE 2.0 વિષય "${topicTitle}" (${sectionTitle}; ${subtopics.join(', ')}) માટે ગુજરાતી માઇન્ડ મેપ JSON બનાવો. root node માં બરાબર 5 મુખ્ય શાખાઓ (children) અને દરેક શાખામાં 3 પેટા-શાખાઓ રાખો. label 2-4 શબ્દ અને summary 1 ટૂંકું વાક્ય.`;

    const parsed = await generateJsonWithFallback(
      prompt,
      schema,
      'Return compact valid JSON mind map in Gujarati.'
    );
    if (!parsed) {
      res.status(502).json({ error: 'માઇન્ડ મેપ બનાવવામાં ખામી આવી.' });
      return;
    }
    cacheSet(cacheKey, parsed);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 3. One-Page Revision Notes
app.post('/api/ai/one-page-notes', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const subtopics = Array.isArray(req.body?.subtopics) ? req.body.subtopics.slice(0, 15).map(String) : [];
    const force = Boolean(req.body?.force);

    const cacheKey = `notes:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        definitions: {
          type: 'array',
          items: {
            type: 'object',
            properties: { term: { type: 'string' }, def: { type: 'string' } },
            required: ['term', 'def'],
          },
        },
        keyPoints: { type: 'array', items: { type: 'string' } },
        importantDates: {
          type: 'array',
          items: {
            type: 'object',
            properties: { date: { type: 'string' }, event: { type: 'string' } },
            required: ['date', 'event'],
          },
        },
        keyPersonalities: {
          type: 'array',
          items: {
            type: 'object',
            properties: { name: { type: 'string' }, role: { type: 'string' } },
            required: ['name', 'role'],
          },
        },
        formulasOrFrameworks: { type: 'array', items: { type: 'string' } },
        examFacts: { type: 'array', items: { type: 'string' } },
      },
      required: ['headline', 'definitions', 'keyPoints', 'importantDates', 'keyPersonalities', 'formulasOrFrameworks', 'examFacts'],
    };

    const prompt = `CCE 2.0 વિષય "${topicTitle}" (${sectionTitle}; ${subtopics.join(', ')}) માટે ટૂંકી ONE-PAGE ગુજરાતી રિવિઝન નોટ્સ: 3 વ્યાખ્યાઓ, 6 મુખ્ય મુદ્દાઓ, 4 તારીખો/ઘટનાઓ, 3 વ્યક્તિઓ, 2 સૂત્રો/માળખા અને 5 પરીક્ષાલક્ષી તથ્યો. દરેક મુદ્દો ટૂંકો અને સચોટ રાખો.`;

    const parsed = await generateJsonWithFallback(
      prompt,
      schema,
      'Return concise one-page Gujarati revision notes JSON.'
    );
    if (!parsed) {
      res.status(502).json({ error: 'રિવિઝન નોટ્સ બનાવવામાં ખામી આવી.' });
      return;
    }
    cacheSet(cacheKey, parsed);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 4. Comprehension Quiz (5 questions & Evaluation)
app.post('/api/ai/comprehension', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const mode = String(req.body?.mode || 'generate');
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const force = Boolean(req.body?.force);

    if (mode === 'evaluate') {
      const question = String(req.body?.question || '').slice(0, 1000);
      const studentAnswer = String(req.body?.studentAnswer || '').slice(0, 3000);
      const schema = {
        type: 'object',
        properties: {
          scoreOutOf10: { type: 'number' },
          verdict: { type: 'string' },
          feedback: { type: 'string' },
          idealAnswer: { type: 'string' },
        },
        required: ['scoreOutOf10', 'verdict', 'feedback', 'idealAnswer'],
      };
      const parsed = await generateJsonWithFallback(
        `વિષય: ${topicTitle}\nપ્રશ્ન: ${question}\nવિદ્યાર્થીનો જવાબ: ${studentAnswer}\n0-10 ગુણ, ટૂંકો verdict, સ્પષ્ટ ગુજરાતી feedback અને સંક્ષિપ્ત આદર્શ જવાબ આપો.`,
        schema,
        'Evaluate concisely in Gujarati JSON.'
      );
      if (!parsed) {
        res.status(502).json({ error: 'જવાબ મૂલ્યાંકનમાં ખામી આવી.' });
        return;
      }
      res.json(parsed);
      return;
    }

    const cacheKey = `comp:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          level: { type: 'string' },
          question: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['level', 'question', 'hint'],
      },
    };
    const questions = (await generateJsonWithFallback<unknown[]>(
      `CCE 2.0 "${topicTitle}" (${sectionTitle}) માટે 5 ગુજરાતી સમજણ પ્રશ્નો: 2 મૂળભૂત, 2 ઉપયોગ આધારિત, 1 ઊંડાણપૂર્વકનો વિશ્લેષણાત્મક. ટૂંકી hint સાથે.`,
      schema,
      'Return array of 5 concise Gujarati comprehension questions.'
    )) || [];
    const payload = { questions };
    if (questions.length > 0) cacheSet(cacheKey, payload);
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 5. 20 Topic-Specific MCQs generated in 2 PARALLEL batches of 10 (cuts latency in HALF!)
app.post('/api/ai/mcqs', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const count = Math.min(20, Math.max(5, Number(req.body?.count || 20)));
    const sourceLabel = String(req.body?.sourceLabel || 'NCERT/GCERT અપેક્ષિત પ્રશ્ન').slice(0, 160);
    const force = Boolean(req.body?.force);

    const cacheKey = `mcqs:${count}:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation: { type: 'string' },
          difficulty: { type: 'string' },
          sourceNote: { type: 'string' },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'difficulty', 'sourceNote'],
      },
    };

    const makeBatch = (batchCount: number, dist: string) =>
      generateJsonWithFallback<unknown[]>(
        `ગુજરાત CCE 2.0 વિષય "${topicTitle}" (${sectionTitle}) માટે બરાબર ${batchCount} ગુજરાતી MCQ (${dist}). 4 વિકલ્પ, correctIndex (0-3), 1-વાક્યની સમજૂતી, sourceNote: "${sourceLabel}". ખોટા PYQ ન આપશો.`,
        schema,
        'Return compact valid JSON array of accurate Gujarati MCQs.'
      );

    const questions = await runCoalesced(cacheKey, async () => {
      let result: unknown[] = [];
      if (count === 20) {
        const [a, b] = await Promise.allSettled([
          makeBatch(10, '5 મૂળભૂત, 5 મધ્યમ'),
          makeBatch(10, '5 ઉપયોગ આધારિત, 3 અદ્યતન, 2 ટ્રિકી'),
        ]);
        const listA = a.status === 'fulfilled' && a.value ? a.value : [];
        const listB = b.status === 'fulfilled' && b.value ? b.value : [];
        result = [...listA, ...listB];
        if (result.length === 0) {
          const reason = a.status === 'rejected' ? a.reason : b.status === 'rejected' ? b.reason : null;
          if (reason) throw reason;
        }
      } else if (count > 10) {
        const half = Math.ceil(count / 2);
        const [a, b] = await Promise.allSettled([
          makeBatch(half, 'સંતુલિત કઠિનતા સ્તર'),
          makeBatch(count - half, 'સંતુલિત કઠિનતા સ્તર'),
        ]);
        const listA = a.status === 'fulfilled' && a.value ? a.value : [];
        const listB = b.status === 'fulfilled' && b.value ? b.value : [];
        result = [...listA, ...listB];
        if (result.length === 0) {
          const reason = a.status === 'rejected' ? a.reason : b.status === 'rejected' ? b.reason : null;
          if (reason) throw reason;
        }
      } else {
        result = (await makeBatch(count, 'સંતુલિત કઠિનતા સ્તર')) || [];
      }
      return result;
    });

    const payload = { questions };
    if (questions.length > 0) cacheSet(cacheKey, payload);
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 6. Examiner's Notes (concise fast generation)
app.post('/api/ai/examiner-notes', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 240);
    const sectionTitle = String(req.body?.sectionTitle || '').slice(0, 200);
    const force = Boolean(req.body?.force);

    const cacheKey = `examiner:${sectionTitle}:${topicTitle}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const schema = {
      type: 'object',
      properties: {
        top10Facts: { type: 'array', items: { type: 'string' } },
        confusedConcepts: {
          type: 'array',
          items: {
            type: 'object',
            properties: { pair: { type: 'string' }, difference: { type: 'string' } },
            required: ['pair', 'difference'],
          },
        },
        expectedQuestions: {
          type: 'array',
          items: {
            type: 'object',
            properties: { question: { type: 'string' }, marks: { type: 'string' }, approach: { type: 'string' } },
            required: ['question', 'marks', 'approach'],
          },
        },
        importantDates: {
          type: 'array',
          items: {
            type: 'object',
            properties: { date: { type: 'string' }, detail: { type: 'string' } },
            required: ['date', 'detail'],
          },
        },
        terminology: {
          type: 'array',
          items: {
            type: 'object',
            properties: { term: { type: 'string' }, explanation: { type: 'string' } },
            required: ['term', 'explanation'],
          },
        },
        commonMistakes: { type: 'array', items: { type: 'string' } },
      },
      required: ['top10Facts', 'confusedConcepts', 'expectedQuestions', 'importantDates', 'terminology', 'commonMistakes'],
    };

    const prompt = `CCE 2.0 "${topicTitle}" (${sectionTitle}) માટે સંક્ષિપ્ત ગુજરાતી Examiner's Notes: 10 તથ્યો, 5 ગૂંચવાતા ખ્યાલો, 5 અપેક્ષિત પ્રશ્નો (PYQ નથી), 4 તારીખો, 4 પરિભાષા અને 4 સામાન્ય ભૂલો. દરેક મુદ્દો 1 ટૂંકા વાક્યમાં.`;

    const parsed = await generateJsonWithFallback(
      prompt,
      schema,
      'Return crisp Gujarati Examiner Notes JSON.'
    );
    if (!parsed) {
      res.status(502).json({ error: 'પરીક્ષકની નોંધ બનાવવામાં ખામી આવી.' });
      return;
    }
    cacheSet(cacheKey, parsed);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 7. Descriptive Writing Lab
app.post('/api/ai/evaluate-writing', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const mode = String(req.body?.mode || 'evaluate');
    const paperType = String(req.body?.paperType || 'GUJARATI_P1');
    const formatName = String(req.body?.formatName || '').slice(0, 120);
    const promptText = String(req.body?.prompt || '').slice(0, 2000);
    const wordLimit = String(req.body?.wordLimit || '200').slice(0, 80);
    const maxMarks = Math.min(100, Math.max(1, Number(req.body?.maxMarks || 10)));
    const isEnglish = paperType === 'ENGLISH_P2';

    if (mode === 'model') {
      const cacheKey = `model:${paperType}:${formatName}:${promptText.slice(0, 120)}`;
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }

      const schema = {
        type: 'object',
        properties: {
          formatGuide: { type: 'string' },
          structurePoints: { type: 'array', items: { type: 'string' } },
          modelAnswer: { type: 'string' },
          tips: { type: 'array', items: { type: 'string' } },
        },
        required: ['formatGuide', 'structurePoints', 'modelAnswer', 'tips'],
      };
      const langNote = isEnglish
        ? 'Write modelAnswer in crisp formal English; write formatGuide, structurePoints, and tips in concise Gujarati.'
        : 'સંપૂર્ણ આદર્શ જવાબ શુદ્ધ અને સંક્ષિપ્ત ગુજરાતીમાં આપો.';
      const parsed = await generateJsonWithFallback(
        `Gujarat CCE 2.0 (${paperType}) Format: ${formatName}\nPrompt: ${promptText}\nLimit: ${wordLimit} words | Marks: ${maxMarks}\n${langNote}`,
        schema,
        'Return concise high-scoring model answer JSON.'
      );
      if (!parsed) {
        res.status(502).json({ error: 'આદર્શ જવાબ તૈયાર કરવામાં ખામી આવી.' });
        return;
      }
      cacheSet(cacheKey, parsed);
      res.json(parsed);
      return;
    }

    const answerText = String(req.body?.answerText || '').slice(0, 15000);
    const wordCount = Number(req.body?.wordCount || 0);
    if (!answerText.trim()) {
      res.status(400).json({ error: 'મૂલ્યાંકન માટે તમારો જવાબ લખો.' });
      return;
    }

    const schema = {
      type: 'object',
      properties: {
        estimatedScore: { type: 'number' },
        rubricBreakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              criterion: { type: 'string' },
              score: { type: 'number' },
              maxScore: { type: 'number' },
              comment: { type: 'string' },
            },
            required: ['criterion', 'score', 'maxScore', 'comment'],
          },
        },
        strengths: { type: 'array', items: { type: 'string' } },
        grammarSpellingErrors: { type: 'array', items: { type: 'string' } },
        factualAndContentNotes: { type: 'array', items: { type: 'string' } },
        improvementSuggestions: { type: 'array', items: { type: 'string' } },
        improvedVersion: { type: 'string' },
        feedbackSummary: { type: 'string' },
      },
      required: [
        'estimatedScore',
        'rubricBreakdown',
        'strengths',
        'grammarSpellingErrors',
        'factualAndContentNotes',
        'improvementSuggestions',
        'improvedVersion',
        'feedbackSummary',
      ],
    };

    const evalPrompt = isEnglish
      ? `Evaluate this Gujarat CCE 2.0 English Paper II answer on grammar, vocabulary, structure, relevance, clarity, and word limit (${wordLimit}, actual ${wordCount}). Max marks: ${maxMarks}.\nFormat: ${formatName}\nPrompt: ${promptText}\nAnswer:\n${answerText}\nKeep feedback in concise Gujarati and improvedVersion in English.`
      : `ગુજરાત CCE 2.0 પરીક્ષક તરીકે વ્યાકરણ, જોડણી, માળખું, વિષયવસ્તુ અને શબ્દમર્યાદા (${wordLimit}, લખેલા ${wordCount}) આધારે સંક્ષિપ્ત મૂલ્યાંકન કરો. મહત્તમ ગુણ: ${maxMarks}.\nપ્રકાર: ${formatName}\nપ્રશ્ન: ${promptText}\nજવાબ:\n${answerText}`;

    const parsed = await generateJsonWithFallback(
      evalPrompt,
      schema,
      'Evaluate concisely and honestly in valid JSON. Never use keyword matching alone.'
    );
    if (!parsed) {
      res.status(502).json({ error: 'જવાબનું મૂલ્યાંકન કરવામાં ખામી આવી.' });
      return;
    }
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 8. Grounded Current Affairs (minimal thinking for MUCH faster search-grounded response!)
app.post('/api/ai/current-affairs', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const category = String(req.body?.category || 'ગુજરાત').slice(0, 80);
    const timeframe = String(req.body?.timeframe || 'તાજેતરના મહત્ત્વના સમાચાર').slice(0, 80);
    const force = Boolean(req.body?.force);

    const cacheKey = `news:${category}:${timeframe}`;
    if (!force) {
      const hit = cacheGet(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }
    }

    const interaction = await withTimeout(
      ai.interactions.create(
        {
          model: FAST_MODEL,
          input: `ગુજરાત CCE 2.0 માટે "${category}" (${timeframe}) ના 4 પ્રમાણિત અને તારીખ સહિતના સાંપ્રત પ્રવાહો (PIB, ગુજરાત સરકાર, RBI, ISRO, IMD જેવા સત્તાવાર સ્ત્રોત) ટૂંકા Markdown માં આપો:
દરેકમાં: શીર્ષક, તારીખ, સ્ત્રોત, 2-વાક્યનો ગુજરાતી સારાંશ, 2 પરીક્ષાલક્ષી તથ્યો અને 1 સંભવિત પ્રશ્ન. કોઈ કાલ્પનિક ઘટના નહીં.`,
          tools: [{ type: 'google_search' }],
          generation_config: FAST_GEN_CONFIG,
          store: false,
        },
        { maxRetries: 0, timeout: 15000 }
      ),
      16000
    );

    const payload = {
      markdown: interaction.output_text || '',
      sources: extractSources(interaction),
      fetchedAt: new Date().toISOString(),
    };
    if (payload.markdown) cacheSet(cacheKey, payload, NEWS_TTL_MS);
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 9. Grounded WebSankul YouTube Lecture Finder (fail fast, no 32s retry loop)
app.post('/api/ai/youtube-links', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const topicTitle = String(req.body?.topicTitle || '').slice(0, 200);
    const cacheKey = `yt:${topicTitle}`;
    const hit = cacheGet(cacheKey);
    if (hit) {
      res.json(hit);
      return;
    }

    const interaction = await withTimeout(
      ai.interactions.create(
        {
          model: FAST_MODEL,
          input: `Find up to 5 real YouTube lecture URLs from WebSankul Official (@WebSankulAcademy, UC2eyGol9iq_-4Yb-P2Mhhqg) about: "${topicTitle}". Keep descriptions brief in Gujarati.`,
          tools: [{ type: 'google_search' }],
          generation_config: FAST_GEN_CONFIG,
          store: false,
        },
        { maxRetries: 0, timeout: 12000 }
      ),
      13000
    );

    const sources = extractSources(interaction).filter(
      (s) => s.url.includes('youtube.com') || s.url.includes('youtu.be')
    );
    const payload = { summary: interaction.output_text || '', videos: sources };
    cacheSet(cacheKey, payload);
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// 10. Mock Test Question Generator (parallel batching when > 10 questions)
app.post('/api/ai/mock-questions', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const examType = String(req.body?.examType || 'PRELIMS');
    const subjectLabel = String(req.body?.subjectLabel || 'Reasoning').slice(0, 120);
    const count = Math.min(20, Math.max(5, Number(req.body?.count || 10)));

    const schema = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          subject: { type: 'string' },
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['subject', 'question', 'options', 'correctIndex', 'explanation'],
      },
    };

    const langGuide = subjectLabel.toLowerCase().includes('english')
      ? 'Write questions and options in English with 1-sentence Gujarati explanations.'
      : 'પ્રશ્નો અને વિકલ્પો શુદ્ધ ગુજરાતીમાં અને સમજૂતી 1 ટૂંકા વાક્યમાં લખો.';

    const makeBatch = (n: number) =>
      generateJsonWithFallback<unknown[]>(
        `CCE 2.0 ${examType} મોક ટેસ્ટ "${subjectLabel}" માટે બરાબર ${n} MCQ. ${langGuide}`,
        schema,
        'Return compact valid JSON array of mock exam MCQs.'
      );

    let questions: unknown[] = [];
    if (count > 10) {
      const half = Math.ceil(count / 2);
      const [a, b] = await Promise.all([makeBatch(half), makeBatch(count - half)]);
      questions = [...(a || []), ...(b || [])];
    } else {
      questions = (await makeBatch(count)) || [];
    }

    res.json({ questions });
  } catch (error) {
    res.status(500).json({ error: formatUpstreamError(error) });
  }
});

// Serve Vite in dev, static dist in production
async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`C.C.E.2.0 AI running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
