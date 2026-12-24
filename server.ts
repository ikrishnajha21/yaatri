import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-only Gemini client (never exposed to browser)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Simple TTL in-memory cache for rate-limited public APIs
interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}
const apiCache = new Map<string, CacheEntry<unknown>>();
function getCached<T>(key: string): T | null {
  const entry = apiCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    apiCache.delete(key);
    return null;
  }
  return entry.data as T;
}
function setCached<T>(key: string, data: T, ttlMs: number): void {
  if (apiCache.size > 300) {
    const firstKey = apiCache.keys().next().value;
    if (firstKey) apiCache.delete(firstKey);
  }
  apiCache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

// Safe local share store with strict path confinement
const DATA_DIR = path.resolve(process.cwd(), '.data');
const SHARED_TRIPS_FILE = path.resolve(DATA_DIR, 'shared-trips.json');
const sharedTripsMap = new Map<string, { trip: unknown; createdAt: string; updatedAt: string }>();

function loadSharedTrips(): void {
  try {
    if (!fs.existsSync(SHARED_TRIPS_FILE)) return;
    const raw = fs.readFileSync(SHARED_TRIPS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, { trip: unknown; createdAt: string; updatedAt: string }>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (/^[a-zA-Z0-9_-]{8,32}$/.test(k)) {
          sharedTripsMap.set(k, v);
        }
      }
    }
  } catch {
    // Start fresh if unreadable
  }
}

function persistSharedTrips(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const resolved = path.resolve(SHARED_TRIPS_FILE);
    if (!resolved.startsWith(DATA_DIR + path.sep)) return;
    const obj: Record<string, { trip: unknown; createdAt: string; updatedAt: string }> = {};
    for (const [k, v] of sharedTripsMap.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(resolved, JSON.stringify(obj, null, 2), 'utf-8');
  } catch {
    // Keep operating in memory
  }
}

loadSharedTrips();

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'YaaTriTravelPlanner/1.0 (Atharva University Hackathon)',
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      code: 'GEMINI_KEY_MISSING',
      message: 'AI key is not configured yet. Please check Settings > Secrets to enable Gemini planning, or load the curated Sample Winter Trip.',
    };
  }
  if (/PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(raw)) {
    return {
      status: 502,
      code: 'GEMINI_AUTH',
      message: 'The configured Gemini API key could not be authenticated. Please verify it in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      code: 'GEMINI_QUOTA',
      message: 'AI rate limit reached right now. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    code: 'GEMINI_ERROR',
    message: `AI planner request failed: ${raw.slice(0, 180)}`,
  };
}

// Validation schemas
const planTripSchema = z.object({
  destinations: z.array(z.string().min(1).max(80)).min(1).max(6),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  travelers: z.number().int().min(1).max(16),
  budgetInr: z.number().min(2000).max(5000000),
  season: z.enum(['Winter', 'Spring', 'Monsoon', 'Autumn']),
  pace: z.enum(['Relaxed', 'Balanced', 'Packed']),
  style: z.enum(['Heritage & Culture', 'Snow & Mountains', 'Food & Markets', 'Festive Christmas', 'Eco & Slow Travel']),
  interests: z.array(z.string().max(40)).max(10).default([]),
  dietary: z.string().max(80).optional(),
  originCity: z.string().max(80).optional(),
});

const chatSchema = z.object({
  message: z.string().min(1).max(1200),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(1500) }))
    .max(12)
    .default([]),
  tripContext: z.record(z.string(), z.unknown()).optional(),
});

const replanSchema = z.object({
  reason: z.string().min(2).max(400),
  targetDay: z.number().int().min(1).max(21).optional(),
  tripSummary: z.record(z.string(), z.unknown()),
});

const budgetOptimizeSchema = z.object({
  targetBudgetInr: z.number().min(2000).max(5000000),
  tripSummary: z.record(z.string(), z.unknown()),
});

const shareTripSchema = z.object({
  trip: z.record(z.string(), z.unknown()),
});

function extractJsonObject(text: string | undefined): unknown {
  if (!text) return null;
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

const OVERPASS_CATEGORIES: Record<string, string> = {
  hospital: 'node["amenity"="hospital"]',
  police: 'node["amenity"="police"]',
  pharmacy: 'node["amenity"="pharmacy"]',
  atm: 'node["amenity"="atm"]',
  cafe: 'node["amenity"="cafe"]',
  restaurant: 'node["amenity"="restaurant"]',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  // 1. Live Weather via Open-Meteo (free, no key)
  app.get('/api/weather', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Invalid lat/lon coordinates.' });
    }
    const cacheKey = `weather:${lat.toFixed(2)}:${lon.toFixed(2)}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) return res.json(cached);

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
      const upstream = await fetchWithTimeout(url, {}, 8000);
      if (!upstream.ok) {
        return res.status(502).json({ error: `Weather service returned ${upstream.status}` });
      }
      const data = await upstream.json();
      setCached(cacheKey, data, 10 * 60 * 1000);
      return res.json(data);
    } catch {
      return res.status(502).json({ error: 'Could not reach Open-Meteo weather service right now.' });
    }
  });

  // 2. Live Currency FX via Frankfurter (free, no key)
  app.get('/api/currency', async (req, res) => {
    const rawBase = String(req.query.base || 'INR').toUpperCase();
    if (!/^[A-Z]{3}$/.test(rawBase)) {
      return res.status(400).json({ error: 'Invalid currency code.' });
    }
    const cacheKey = `fx:${rawBase}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) return res.json(cached);

    try {
      const symbols = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD', 'AED', 'THB', 'CAD']
        .filter((s) => s !== rawBase)
        .join(',');
      const url = `https://api.frankfurter.app/latest?from=${rawBase}&to=${symbols}`;
      const upstream = await fetchWithTimeout(url, {}, 8000);
      if (!upstream.ok) {
        return res.status(502).json({ error: `Currency service returned ${upstream.status}` });
      }
      const data = await upstream.json();
      setCached(cacheKey, data, 60 * 60 * 1000);
      return res.json(data);
    } catch {
      return res.status(502).json({ error: 'Could not reach Frankfurter exchange rate service.' });
    }
  });

  // 3. Live Routing via OSRM public server (strictly validated coordinates + cache)
  app.get('/api/route', async (req, res) => {
    const coordsRaw = String(req.query.coords || '');
    const modeRaw = String(req.query.mode || 'driving');
    const profile = modeRaw === 'foot' || modeRaw === 'walking' ? 'foot' : modeRaw === 'cycling' ? 'cycling' : 'driving';

    const pairs = coordsRaw
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean);

    if (pairs.length < 2 || pairs.length > 15) {
      return res.status(400).json({ error: 'Provide between 2 and 15 lon,lat coordinate pairs.' });
    }
    const validatedPairs: string[] = [];
    for (const pair of pairs) {
      const [lonS, latS] = pair.split(',');
      const lon = Number(lonS);
      const lat = Number(latS);
      if (!Number.isFinite(lon) || !Number.isFinite(lat) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({ error: `Invalid coordinate pair: ${pair}` });
      }
      validatedPairs.push(`${lon.toFixed(5)},${lat.toFixed(5)}`);
    }

    const cacheKey = `osrm:${profile}:${validatedPairs.join(';')}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) return res.json(cached);

    try {
      const url = `https://router.project-osrm.org/route/v1/${profile}/${validatedPairs.join(';')}?overview=full&geometries=geojson&steps=false`;
      const upstream = await fetchWithTimeout(url, {}, 9000);
      if (!upstream.ok) {
        return res.status(502).json({ error: `OSRM routing returned ${upstream.status}` });
      }
      const data = await upstream.json();
      setCached(cacheKey, data, 15 * 60 * 1000);
      return res.json(data);
    } catch {
      return res.status(502).json({ error: 'OSRM routing service unavailable; using straight-line estimates.' });
    }
  });

  // 4. Nearby Places & Emergency Services via Overpass API
  app.get('/api/nearby', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const category = String(req.query.category || 'restaurant').toLowerCase();
    const radius = Math.min(5000, Math.max(500, Number(req.query.radius || 2500)));

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Invalid lat/lon coordinates.' });
    }
    const selector = OVERPASS_CATEGORIES[category];
    if (!selector) {
      return res.status(400).json({ error: 'Unsupported nearby category.' });
    }

    const cacheKey = `overpass:${category}:${lat.toFixed(3)}:${lon.toFixed(3)}:${Math.round(radius / 500)}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) return res.json(cached);

    const query = `[out:json][timeout:10];${selector}(around:${radius},${lat.toFixed(4)},${lon.toFixed(4)});out 12;`;
    try {
      const upstream = await fetchWithTimeout(
        'https://overpass-api.de/api/interpreter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
        },
        11000
      );
      if (!upstream.ok) {
        return res.status(502).json({ error: `Overpass API returned ${upstream.status}` });
      }
      const data = (await upstream.json()) as {
        elements?: Array<{
          id: number;
          lat: number;
          lon: number;
          tags?: Record<string, string>;
        }>;
      };
      const items = (data.elements || [])
        .filter((el) => el.lat && el.lon)
        .slice(0, 10)
        .map((el) => ({
          id: String(el.id),
          name: el.tags?.name || el.tags?.['name:en'] || `Unnamed ${category}`,
          category,
          lat: el.lat,
          lon: el.lon,
          address: [el.tags?.['addr:street'], el.tags?.['addr:city']].filter(Boolean).join(', ') || undefined,
          phone: el.tags?.phone || el.tags?.['contact:phone'] || undefined,
          openingHours: el.tags?.opening_hours || undefined,
        }));
      const result = { items, source: 'OpenStreetMap Overpass API' };
      setCached(cacheKey, result, 15 * 60 * 1000);
      return res.json(result);
    } catch {
      return res.status(502).json({ error: 'Could not reach Overpass API right now.' });
    }
  });

  // 5. Server-side AI Trip Generator (Gemini Interactions API)
  app.post('/api/ai/plan-trip', async (req, res) => {
    const parsed = planTripSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid trip request parameters.', details: parsed.error.flatten() });
    }
    const p = parsed.data;
    const startMs = Date.parse(p.startDate);
    const endMs = Date.parse(p.endDate);
    const dayCount = Math.max(1, Math.min(7, Math.round((endMs - startMs) / 86400000) + 1));

    try {
      const ai = getGeminiClient();
      const prompt = `Create a realistic, richly detailed ${dayCount}-day ${p.season} travel itinerary for "${p.destinations.join(' → ')}" departing from "${p.originCity || 'New Delhi'}".
Travelers: ${p.travelers} | Total Budget Cap: ₹${p.budgetInr} INR | Pace: ${p.pace} | Style: ${p.style}
Interests: ${p.interests.join(', ') || 'Culture, local food, scenic winter spots'} | Dietary: ${p.dietary || 'Flexible'}
Start date: ${p.startDate} | End date: ${p.endDate}.

Return ONLY valid JSON matching the schema. Use accurate latitude and longitude coordinates for each real place, realistic opening hours (HH:MM 24h), estimated INR costs (marked as sample estimates), 3-4 activities per day, balanced daily travel times, practical winter packing items, document checklist, safety guidance, and eco tips. Keep descriptions crisp and editorial.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are YaaTri, a senior travel concierge specializing in winter and multi-destination itineraries with INR budgeting. Produce accurate coordinates, honest estimated costs, and respectful cultural notes.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              destinationInfo: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    country: { type: 'string' },
                    lat: { type: 'number' },
                    lon: { type: 'number' },
                    currencyCode: { type: 'string' },
                    emergencyPolice: { type: 'string' },
                    emergencyMedical: { type: 'string' },
                    safetyNote: { type: 'string' },
                    bestMonths: { type: 'string' },
                  },
                  required: ['name', 'country', 'lat', 'lon', 'currencyCode', 'emergencyPolice', 'emergencyMedical', 'safetyNote', 'bestMonths'],
                },
              },
              days: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    dayNumber: { type: 'integer' },
                    date: { type: 'string' },
                    city: { type: 'string' },
                    theme: { type: 'string' },
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          title: { type: 'string' },
                          category: { type: 'string', enum: ['Sightseeing', 'Dining', 'Experience', 'Transit', 'Stay', 'Hidden Gem'] },
                          startTime: { type: 'string' },
                          endTime: { type: 'string' },
                          openTime: { type: 'string' },
                          closeTime: { type: 'string' },
                          location: { type: 'string' },
                          lat: { type: 'number' },
                          lon: { type: 'number' },
                          costInr: { type: 'number' },
                          indoor: { type: 'boolean' },
                          description: { type: 'string' },
                          travelTip: { type: 'string' },
                          ecoScore: { type: 'string', enum: ['Low Carbon', 'Moderate', 'High Carbon'] },
                        },
                        required: ['title', 'category', 'startTime', 'endTime', 'openTime', 'closeTime', 'location', 'lat', 'lon', 'costInr', 'indoor', 'description', 'travelTip', 'ecoScore'],
                      },
                    },
                  },
                  required: ['dayNumber', 'date', 'city', 'theme', 'items'],
                },
              },
              budgetEstimates: {
                type: 'object',
                properties: {
                  flightsInr: { type: 'number' },
                  staysInr: { type: 'number' },
                  foodInr: { type: 'number' },
                  activitiesInr: { type: 'number' },
                  localTransitInr: { type: 'number' },
                },
                required: ['flightsInr', 'staysInr', 'foodInr', 'activitiesInr', 'localTransitInr'],
              },
              packingSuggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    category: { type: 'string', enum: ['Clothing', 'Footwear', 'Health', 'Tech', 'Winter Gear'] },
                    reason: { type: 'string' },
                  },
                  required: ['label', 'category', 'reason'],
                },
              },
              ecoTips: { type: 'array', items: { type: 'string' } },
              weatherNote: { type: 'string' },
            },
            required: ['title', 'summary', 'destinationInfo', 'days', 'budgetEstimates', 'packingSuggestions', 'ecoTips', 'weatherNote'],
          },
        },
      });

      const data = extractJsonObject(interaction.output_text);
      return res.json({ trip: data, generatedBy: 'gemini-helium' });
    } catch (err) {
      const info = formatGeminiError(err);
      return res.status(info.status).json({ error: info.message, code: info.code });
    }
  });

  // 6. Server-side Trip-Aware AI Chatbot with Confirmed Actions
  app.post('/api/ai/chat', async (req, res) => {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid chat message.' });
    }
    const { message, history, tripContext } = parsed.data;
    try {
      const ai = getGeminiClient();
      const historyText = history.map((h) => `${h.role === 'user' ? 'Traveler' : 'YaaTri'}: ${h.text}`).join('\n');
      const prompt = `Current Trip State (JSON):
${JSON.stringify(tripContext ?? {}).slice(0, 9000)}

Recent Conversation:
${historyText || '(none)'}

Traveler's new message:
"${message}"

Instructions:
- Answer concisely, warmly, and practically in plain English referencing the actual trip above (default currency INR).
- If the traveler asks to ADD a place/activity, REMOVE an existing item, or RESCHEDULE an item (move its day or time), include a single "proposedAction" object so the traveler can confirm it before anything changes.
- Otherwise set "proposedAction" to null.
- Never claim to have already changed the trip; always ask the traveler to confirm the proposed card.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are YaaTri, a winter travel assistant inside an itinerary planner. Be crisp (2-4 sentences). Propose structured mutations ONLY when requested or clearly helpful, and never modify state without user confirmation.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              proposedAction: {
                type: ['object', 'null'],
                properties: {
                  type: { type: 'string', enum: ['add_item', 'remove_item', 'reschedule_item'] },
                  summary: { type: 'string' },
                  targetItemId: { type: 'string' },
                  targetDay: { type: 'integer' },
                  newStartTime: { type: 'string' },
                  newEndTime: { type: 'string' },
                  newItem: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      category: { type: 'string', enum: ['Sightseeing', 'Dining', 'Experience', 'Transit', 'Stay', 'Hidden Gem'] },
                      dayNumber: { type: 'integer' },
                      startTime: { type: 'string' },
                      endTime: { type: 'string' },
                      openTime: { type: 'string' },
                      closeTime: { type: 'string' },
                      location: { type: 'string' },
                      lat: { type: 'number' },
                      lon: { type: 'number' },
                      costInr: { type: 'number' },
                      indoor: { type: 'boolean' },
                      description: { type: 'string' },
                    },
                  },
                },
                required: ['type', 'summary'],
              },
            },
            required: ['reply', 'proposedAction'],
          },
        },
      });

      const data = extractJsonObject(interaction.output_text);
      return res.json(data);
    } catch (err) {
      const info = formatGeminiError(err);
      return res.status(info.status).json({ error: info.message, code: info.code });
    }
  });

  // 7. Server-side AI Replanner (Feature 40)
  app.post('/api/ai/replan', async (req, res) => {
    const parsed = replanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid replan request.' });
    }
    const { reason, targetDay, tripSummary } = parsed.data;
    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Replan ${targetDay ? `Day ${targetDay}` : 'this trip'} because: "${reason}".
Current trip snapshot:
${JSON.stringify(tripSummary).slice(0, 8000)}

Provide a practical rationale and updated replacement activities for the affected day(s) in valid JSON. Keep opening hours realistic and costs in INR.`,
        system_instruction: 'You are YaaTri, an expert travel replanner adjusting itineraries gracefully for weather, fatigue, delays, or budgets.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              rationale: { type: 'string' },
              targetDay: { type: 'integer' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    category: { type: 'string', enum: ['Sightseeing', 'Dining', 'Experience', 'Transit', 'Stay', 'Hidden Gem'] },
                    startTime: { type: 'string' },
                    endTime: { type: 'string' },
                    openTime: { type: 'string' },
                    closeTime: { type: 'string' },
                    location: { type: 'string' },
                    lat: { type: 'number' },
                    lon: { type: 'number' },
                    costInr: { type: 'number' },
                    indoor: { type: 'boolean' },
                    description: { type: 'string' },
                    travelTip: { type: 'string' },
                  },
                  required: ['title', 'category', 'startTime', 'endTime', 'openTime', 'closeTime', 'location', 'lat', 'lon', 'costInr', 'indoor', 'description', 'travelTip'],
                },
              },
            },
            required: ['rationale', 'targetDay', 'items'],
          },
        },
      });
      return res.json(extractJsonObject(interaction.output_text));
    } catch (err) {
      const info = formatGeminiError(err);
      return res.status(info.status).json({ error: info.message, code: info.code });
    }
  });

  // 8. Server-side AI Budget Optimizer (Feature 3)
  app.post('/api/ai/optimize-budget', async (req, res) => {
    const parsed = budgetOptimizeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid budget optimization request.' });
    }
    const { targetBudgetInr, tripSummary } = parsed.data;
    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Optimize this trip's spending toward a target total budget of ₹${targetBudgetInr} INR.
Current trip summary:
${JSON.stringify(tripSummary).slice(0, 8000)}

Return concrete savings ideas across flights, stays, dining, transit, or activities with exact estimated INR savings.`,
        system_instruction: 'You are YaaTri, a practical budget travel advisor working exclusively in INR with clear trade-offs.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              totalEstimatedSavingsInr: { type: 'number' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    suggestion: { type: 'string' },
                    savingsInr: { type: 'number' },
                    tradeoff: { type: 'string' },
                  },
                  required: ['category', 'suggestion', 'savingsInr', 'tradeoff'],
                },
              },
            },
            required: ['summary', 'totalEstimatedSavingsInr', 'recommendations'],
          },
        },
      });
      return res.json(extractJsonObject(interaction.output_text));
    } catch (err) {
      const info = formatGeminiError(err);
      return res.status(info.status).json({ error: info.message, code: info.code });
    }
  });

  // 9. Shareable Trip Link API (Feature 34)
  app.post('/api/trips/share', (req, res) => {
    const parsed = shareTripSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid trip payload.' });
    }
    const id = crypto.randomBytes(6).toString('base64url');
    const now = new Date().toISOString();
    sharedTripsMap.set(id, { trip: parsed.data.trip, createdAt: now, updatedAt: now });
    persistSharedTrips();
    return res.json({ id, sharePath: `?trip=${id}` });
  });

  app.get('/api/trips/:id', (req, res) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{8,32}$/.test(id)) {
      return res.status(400).json({ error: 'Invalid trip share ID.' });
    }
    const entry = sharedTripsMap.get(id);
    if (!entry) {
      return res.status(404).json({ error: 'Shared trip not found or expired.' });
    }
    return res.json({ id, trip: entry.trip, updatedAt: entry.updatedAt });
  });

  // Serve Vite middlewares in dev, or built static dist in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const clientDir = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(process.cwd(), 'dist');
    app.use(express.static(clientDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YaaTri server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
