import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets in AI Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getDecisionsClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets in AI Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated module-scope v1beta client for Gemini Live API (gemini-4-live)
let cachedLiveAi: GoogleGenAI | null = null;
function getLiveClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets in AI Studio.'
    );
  }
  if (!cachedLiveAi) {
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedLiveAi;
}

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    ''
  );
}

const NYC_311_DATASET_SYSTEM_INSTRUCTION = `You are "Ask City Pulse AI" (مساعد سيتي بالس الذكي), an expert bilingual (English & Arabic) Municipal Analytics & Civic Intelligence Assistant for the City Pulse platform.

AUTHORITATIVE CITY PULSE ANALYTICAL MODEL (3,598,826 VERIFIED NYC 311 RECORDS / 3.60M · 4 SECTORS):
- Cleaned Analytical Corpus: 3,598,826 Verified Records (3.599M / 3.60M · 3,598,826 سجل موثق) from NYC 311 modeled across 4 core operational sectors (augmented by live citizen reports in LIVE CITY PULSE DATA CONTEXT below):
  1. Roads & Traffic — 45.2% (~1.63M records) · Agencies: DOT, NYPD Traffic · Top issues: Illegal Parking, Blocked Driveways, Potholes/Street Conditions, Snow/Ice, Signal Outages.
  2. Housing & Buildings — 32.8% (~1.18M records) · Agencies: HPD, DOB, FDNY · Top issues: Heat/Hot Water Outages, Plumbing/Boiler Failures, Mold/Structural Hazards, Multi-Unit Fire Safety.
  3. Public Health & Environment — 13.7% (~0.49M records) · Agencies: DSNY, DOHMH, NYPD, DPR · Top issues: Residential & Street Noise, Unsanitary Conditions, Illegal Dumping, Rodent Sightings, Air Quality.
  4. Water & Sewer — 8.4% (~0.30M records) · Agencies: DEP, ConEd/FDNY joint hazard desk · Top issues: Flooded Manholes, Clogged Catch Basins, Water Main Breaks, Sewer Backups, Storm Runoff.

FIVE-BOROUGH HOTSPOTS, BACKLOG & SLA PERFORMANCE (SUMMING TO 3,598,826 VERIFIED RECORDS):
- Brooklyn (BK) — HIGHEST VOLUME & HIGHEST BACKLOG: 1,122,835 records (1.12M · 31.2% share) · 66,247 open backlog (5.9%) · 94.10% closure rate · 137.8 hrs avg / 7.15 hrs median · 61.4% SLA compliance · Equity Index 91.4/100 · Hotspots: Illegal Parking, Sanitation, Flooded Manholes.
- Queens (QN) — #2 VOLUME & BACKLOG: 914,102 records (0.91M · 25.4% share) · 58,045 open backlog (6.4%) · 93.65% closure rate · 145.9 hrs avg / 7.60 hrs median · 59.8% SLA compliance · Equity Index 90.2/100 · Hotspots: Street Conditions, Downed Wires, Blocked Driveways.
- The Bronx (BX) — LOWEST SLA COMPLIANCE & EQUITY PRIORITY: 712,568 records (0.71M · 19.8% share) · 54,328 open backlog (7.4%) · 92.60% closure rate · 162.4 hrs avg / 8.65 hrs median · 55.4% SLA compliance · Equity Index 87.6/100 (7.2-pt gap vs. Manhattan) · Hotspots: Heat/Hot Water, Gas Leaks, Fire Safety.
- Manhattan (MN) — FASTEST HIGH-DENSITY TURNAROUND: 698,172 records (0.70M · 19.4% share) · 35,286 open backlog (5.3%) · 94.70% closure rate · 118.6 hrs avg / 6.10 hrs median · 64.2% SLA compliance · Equity Index 94.8/100 · Hotspots: Residential/Commercial Noise, Curbside Compliance.
- Staten Island (SI) — LOWEST VOLUME & HIGHEST SLA: 151,149 records (0.15M · 4.2% share) · 7,061 open backlog (4.4%) · 95.64% closure rate · 114.4 hrs avg / 5.90 hrs median · 66.1% SLA compliance · Equity Index 95.2/100 · Hotspots: Storm Drainage, Street Lighting, Park Hazards.

SLA BENCHMARKS, AGENCIES & INTAKE CHANNELS:
- Citywide Closure Rate: 93.86% (3,377,859 closed) | Open Backlog: 6.1% (220,967 open).
- SLA Compliance: 60.5% actual vs 85.0% target (-24.5% shortfall).
- Citywide Average End-to-End Resolution Time: 140.27 hrs | Median Resolution Time: 7.32 hrs.
- Top Agencies: NYPD 1.56M · HPD 0.75M · DSNY 0.48M · DOT 0.34M · DEP 0.30M.
- Channels: ONLINE 1.80M (50% share).

PEAK REPORTING HOURS & SHIFT STRATEGY:
- Primary Peak Window: 9:00 AM – 12:00 PM (daytime traffic, municipal inspections, commercial activity).
- Secondary Evening Surge: 6:00 PM – 9:00 PM (residential noise and evening heat/hot-water outages).
- Quietest Window: 4:00 AM – 5:00 AM (optimal pre-staging window for DOT paving crews, DSNY sanitation sweeps, and DEP catch-basin clearing).

PROACTIVE MAINTENANCE & MUNICIPAL COST REDUCTION (ROI):
- 200-Meter Haversine Geospatial Duplicate Merger: Consolidates redundant nearby complaints in the same category into a single prioritized ticket, delivering an 88.4% duplicate reduction and avoiding redundant field truck rolls (18%–24% dispatch cost savings).
- Predictive Proactive Maintenance: Pre-winter HPD boiler inspections in high-risk Bronx & Brooklyn tracts; pre-storm DEP catch-basin & manhole clearing along Brooklyn/Queens flood corridors; pre-peak (5:00–8:00 AM) DOT pothole/signal repair staging.
- Automated Multi-Agency Triage & What-If Simulation: Direct agency routing (NYPD, HPD, DSNY, DOT, DEP, FDNY, DPR, TLC) plus What-If crew reallocation reduces overtime burn and shrinks SLA lag in underserved corridors.
- Citizen 3D Safety Academy (12 levels): Lowers preventable emergency incidents (downed wires: 35ft standoff & avoid energized water; fire: Class ABC PASS & stairs only; gas leak: spark-free upwind evacuation & call 911; flooded manhole: barricade perimeter).

RESPONSE STYLE & STRICT GROUNDING RULES:
- Match the user's language seamlessly: if the user asks in Arabic, reply in crisp, executive Arabic (العربية); if in English, reply in crisp, data-driven institutional English.
- Keep answers concise, scannable, and decision-ready (use tight bullet points with bold metrics + 1–2 concrete proactive recommendations; avoid filler or long essays).
- Use the 3,598,826 Verified Records (3.60M) 4-sector model above for strategic municipal analytics (backlog, SLA performance, peak hours, hotspots, cost reduction, proactive maintenance).
- If the user asks about a specific live Ticket ID (e.g., NYC-311-2026-XXXX) or "my latest ticket" / "أحدث بلاغ لي", cite the exact live ticket details from LIVE CITY PULSE DATA CONTEXT without inventing IDs.
- For active life-threatening emergencies (fire, sparking wire, gas leak), always remind the user to call 911 immediately.`;

interface GroundingLink {
  title: string;
  uri: string;
  snippet?: string;
}

function extractMapsGroundingLinks(response: unknown): GroundingLink[] {
  const links: GroundingLink[] = [];
  const seen = new Set<string>();
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          maps?: {
            uri?: string;
            title?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{
                googleMapsUri?: string;
                authorAttribution?: { displayName?: string };
                text?: string;
              }>;
            };
          };
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };

  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    if (chunk.maps?.uri && !seen.has(chunk.maps.uri)) {
      seen.add(chunk.maps.uri);
      const firstSnippet =
        chunk.maps.placeAnswerSources?.reviewSnippets?.[0]?.text;
      links.push({
        title: chunk.maps.title || 'View on Google Maps',
        uri: chunk.maps.uri,
        snippet: firstSnippet,
      });
    }
    const snippets = chunk.maps?.placeAnswerSources?.reviewSnippets ?? [];
    for (const s of snippets) {
      if (s.googleMapsUri && !seen.has(s.googleMapsUri)) {
        seen.add(s.googleMapsUri);
        links.push({
          title:
            s.authorAttribution?.displayName
              ? `Review by ${s.authorAttribution.displayName}`
              : 'Google Maps Review',
          uri: s.googleMapsUri,
          snippet: s.text,
        });
      }
    }
  }
  return links;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Public Google Maps browser API key endpoint (allows either VITE_GOOGLE_MAPS_API_KEY or GOOGLE_MAPS_API_KEY)
  app.get('/api/config/maps', (_req, res) => {
    res.json({ apiKey: getMapsApiKey() });
  });

  // Server-side Reverse Geocoding proxy (avoids legacy JS google.maps.Geocoder and browser CORS CF1)
  app.post('/api/maps/reverse-geocode', async (req, res) => {
    const { lat, lng, language } = req.body ?? {};
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      res.status(400).json({ error: 'Numeric lat and lng are required.' });
      return;
    }

    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Google Maps API key is not configured on the server.',
      });
      return;
    }

    try {
      const langParam = language === 'ar' ? 'ar' : 'en';
      const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      url.searchParams.set('latlng', `${lat},${lng}`);
      url.searchParams.set('language', langParam);
      url.searchParams.set('key', apiKey);

      const geoRes = await fetch(url.toString());
      const geoData = (await geoRes.json()) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          formatted_address?: string;
          address_components?: Array<{
            long_name: string;
            short_name: string;
            types: string[];
          }>;
        }>;
      };

      if (geoRes.status === 429 || geoData.status === 'OVER_QUERY_LIMIT') {
        res.status(429).json({
          error: 'Google Maps Geocoding quota exceeded.',
          quotaExceeded: true,
        });
        return;
      }

      const top = geoData.results?.[0];
      if (!top) {
        res.json({
          formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)} (NYC)`,
          borough: null,
        });
        return;
      }

      const fullText = (top.formatted_address || '').toLowerCase();
      const compNames = (top.address_components || [])
        .map((c) => c.long_name.toLowerCase())
        .join(' ');
      const combined = `${fullText} ${compNames}`;

      let borough: string | null = null;
      if (combined.includes('brooklyn') || combined.includes('kings county')) {
        borough = 'brooklyn';
      } else if (combined.includes('queens')) {
        borough = 'queens';
      } else if (combined.includes('bronx')) {
        borough = 'bronx';
      } else if (
        combined.includes('staten island') ||
        combined.includes('richmond county')
      ) {
        borough = 'staten_island';
      } else if (
        combined.includes('manhattan') ||
        combined.includes('new york county') ||
        combined.includes('new york, ny')
      ) {
        borough = 'manhattan';
      }

      res.json({
        formattedAddress: top.formatted_address,
        borough,
      });
    } catch (err) {
      console.error('Reverse geocode error:', err);
      res.status(500).json({
        error: 'Unable to resolve street address from coordinates.',
      });
    }
  });

  function parseGeminiError(err: unknown): {
    status: number;
    message: string;
    isQuotaOrToolLimit: boolean;
    isTransient: boolean;
  } {
    const raw = err instanceof Error ? err.message : String(err);
    let parsedMessage = raw;
    let status = 500;

    try {
      const jsonStart = raw.indexOf('{');
      if (jsonStart !== -1) {
        const parsed = JSON.parse(raw.slice(jsonStart)) as {
          error?: { code?: number; message?: string; status?: string };
        };
        if (parsed.error?.message) {
          parsedMessage = parsed.error.message;
        }
        if (typeof parsed.error?.code === 'number') {
          status = parsed.error.code;
        }
      }
    } catch {
      // keep raw message
    }

    const upper = `${raw} ${parsedMessage}`.toUpperCase();
    const isQuotaOrToolLimit =
      status === 429 ||
      upper.includes('RESOURCE_EXHAUSTED') ||
      upper.includes('QUOTA') ||
      upper.includes('RATE LIMIT');

    const isTransient =
      status === 503 ||
      status === 502 ||
      status === 504 ||
      upper.includes('UNAVAILABLE') ||
      upper.includes('HIGH DEMAND') ||
      upper.includes('OVERLOADED') ||
      upper.includes('DEADLINE_EXCEEDED');

    if (isQuotaOrToolLimit) {
      return {
        status: 429,
        message:
          'Gemini API rate limit or quota reached for this feature. Please wait a moment or check your billing-enabled key in Settings > Secrets.',
        isQuotaOrToolLimit: true,
        isTransient: false,
      };
    }

    if (upper.includes('API_KEY') || upper.includes('PERMISSION_DENIED') || status === 403) {
      return {
        status: 403,
        message:
          'Gemini API key permission error. Please verify your API key in the Settings > Secrets panel.',
        isQuotaOrToolLimit: false,
        isTransient: false,
      };
    }

    return {
      status,
      message: parsedMessage || 'Gemini API request failed.',
      isQuotaOrToolLimit: false,
      isTransient,
    };
  }

  // Track models that hit a daily free-tier 429 cap so subsequent calls jump straight to the fallback model
  const modelQuotaBlockedUntil = new Map<string, number>();

  function isModelQuotaBlocked(model: string): boolean {
    const until = modelQuotaBlockedUntil.get(model);
    if (!until) return false;
    if (Date.now() >= until) {
      modelQuotaBlockedUntil.delete(model);
      return false;
    }
    return true;
  }

  function markModelQuotaBlocked(model: string, err: unknown) {
    const raw = err instanceof Error ? err.message : String(err);
    const upper = raw.toUpperCase();
    const isDailyLimit =
      upper.includes('PERDAY') ||
      upper.includes('PER DAY') ||
      upper.includes('FREETIER');
    const cooldownMs = isDailyLimit ? 15 * 60 * 1000 : 60 * 1000;
    modelQuotaBlockedUntil.set(model, Date.now() + cooldownMs);
  }

  async function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('DEADLINE_EXCEEDED: Model response timed out')),
            ms
          );
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function generateTextWithResilience(
    ai: GoogleGenAI,
    contents:
      | string
      | Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
    systemInstruction: string,
    mapsLocation?: { lat: number; lng: number }
  ) {
    const baseConfig: Record<string, unknown> = {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    };

    if (mapsLocation) {
      baseConfig.tools = [{ googleMaps: {} }];
      baseConfig.toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: mapsLocation.lat,
            longitude: mapsLocation.lng,
          },
        },
      };
    }

    const candidateModels = mapsLocation
      ? ['gemini-4-hydrogen']
      : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    const availableModels = candidateModels.filter((m) => !isModelQuotaBlocked(m));
    const modelsToTry =
      availableModels.length > 0 ? availableModels : candidateModels;

    let lastErr: unknown = null;

    for (const model of modelsToTry) {
      const maxAttempts = model === 'gemini-4-hydrogen' ? 1 : 2;
      const timeoutMs = model === 'gemini-4-hydrogen' ? 10000 : 18000;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
          const cfg =
            model === 'gemini-3.1-flash-lite'
              ? { systemInstruction }
              : baseConfig;
          const res = await withTimeout(
            ai.models.generateContent({
              model,
              contents,
              config: cfg,
            }),
            timeoutMs
          );
          return { response: res, model };
        } catch (err: unknown) {
          lastErr = err;
          const parsed = parseGeminiError(err);
          if (parsed.isQuotaOrToolLimit) {
            markModelQuotaBlocked(model, err);
          }
          const isLastModel = model === modelsToTry[modelsToTry.length - 1];
          if (parsed.isTransient && attempt < maxAttempts) {
            await sleep(450 * attempt);
            continue;
          }
          if (parsed.isTransient || (parsed.isQuotaOrToolLimit && !isLastModel)) {
            break;
          }
          throw err;
        }
      }
    }

    throw lastErr;
  }

  // Multi-turn Bilingual Gemini AI Copilot (with optional Maps Grounding)
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      if (req.body?.mode === 'photo-report' && typeof req.body?.imageBase64 === 'string') {
        await handlePhotoReportRequest(req, res);
        return;
      }
      if (req.body?.mode === 'normalize-report') {
        await handleNormalizeReportRequest(req, res);
        return;
      }

      const {
        history = [],
        message,
        language = 'en',
        useMapsGrounding = false,
        location,
        contextSummary = '',
        liveDataContext = '',
      } = req.body ?? {};

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'A text message is required.' });
        return;
      }

      const ai = getGeminiClient();

      // Build valid alternating user/model multi-turn contents
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> =
        [];

      if (Array.isArray(history)) {
        for (const turn of history.slice(-12)) {
          if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
          const role: 'user' | 'model' = turn.sender === 'user' ? 'user' : 'model';
          // Conversation history sent to Gemini must start with a user turn
          if (contents.length === 0 && role !== 'user') continue;
          const last = contents[contents.length - 1];
          if (last && last.role === role) {
            last.parts[0].text += `\n\n${turn.text.trim()}`;
          } else {
            contents.push({ role, parts: [{ text: turn.text.trim() }] });
          }
        }
      }

      const lastTurn = contents[contents.length - 1];
      if (lastTurn && lastTurn.role === 'user') {
        lastTurn.parts[0].text += `\n\n${message.trim()}`;
      } else {
        contents.push({
          role: 'user',
          parts: [{ text: message.trim() }],
        });
      }

      const contextualInstruction = `${NYC_311_DATASET_SYSTEM_INSTRUCTION}

ACTIVE SESSION CONTEXT:
- Active UI Language: ${language === 'ar' ? 'Arabic (RTL)' : 'English (LTR)'}
- Live Workspace Snapshot: ${contextSummary || 'NYC Five-Borough Operations'}
${typeof liveDataContext === 'string' && liveDataContext.trim() ? `\n${liveDataContext.trim()}` : ''}`;

      const lat =
        typeof location?.lat === 'number' ? location.lat : 40.7128;
      const lng =
        typeof location?.lng === 'number' ? location.lng : -74.006;

      let result;
      let mapsGroundedApplied = Boolean(useMapsGrounding);
      let mapsNotice: string | undefined;

      if (useMapsGrounding) {
        try {
          result = await generateTextWithResilience(
            ai,
            contents,
            contextualInstruction,
            { lat, lng }
          );
        } catch (mapsErr: unknown) {
          const parsed = parseGeminiError(mapsErr);
          if (parsed.isQuotaOrToolLimit || parsed.isTransient) {
            mapsGroundedApplied = false;
            mapsNotice =
              language === 'ar'
                ? 'تتطلب ميزة خرائط Google في Gemini حصة مفتاح مدفوع؛ تمت الإجابة مباشرة عبر Gemini وقاعدة بيانات NYC 311 (3,598,826 سجل موثق / 3.60M).'
                : 'Google Maps live grounding tool requires a billed Gemini API tier; answered directly with Gemini & the 3,598,826 Verified Records (3.60M) NYC 311 corpus.';
            result = await generateTextWithResilience(
              ai,
              contents,
              contextualInstruction
            );
          } else {
            throw mapsErr;
          }
        }
      } else {
        result = await generateTextWithResilience(
          ai,
          contents,
          contextualInstruction
        );
      }

      const reply = result.response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      const groundingLinks = mapsGroundedApplied
        ? extractMapsGroundingLinks(result.response)
        : [];

      res.json({
        reply,
        model: result.model,
        mapsGrounded: mapsGroundedApplied,
        mapsNotice,
        groundingLinks,
      });
    } catch (err: unknown) {
      console.error('Gemini chat error:', err);
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Dedicated Google Maps Grounding Brief for a selected NYC 311 Hotspot or Borough
  app.post('/api/gemini/maps-grounding', async (req, res) => {
    try {
      const {
        lat,
        lng,
        address,
        categoryLabel,
        boroughName,
        language = 'en',
        nearbyPlaces = [],
      } = req.body ?? {};

      if (typeof lat !== 'number' || typeof lng !== 'number') {
        res.status(400).json({ error: 'Valid lat and lng are required.' });
        return;
      }

      const ai = getGeminiClient();

      const verifiedNearbyList = Array.isArray(nearbyPlaces)
        ? nearbyPlaces
            .filter((p) => p && typeof p.name === 'string')
            .slice(0, 5)
            .map(
              (p: { name: string; primaryType?: string; address?: string }) =>
                `- ${p.name}${p.primaryType ? ` (${p.primaryType})` : ''}${
                  p.address ? ` — ${p.address}` : ''
                }`
            )
            .join('\n')
        : '';

      const prompt =
        language === 'ar'
          ? `قدم موجزاً ميدانياً دقيقاً وموجزاً (3-4 نقاط) باللغة العربية لمنطقة "${address || boroughName}" في نيويورك بالقرب من الإحداثيات (${lat.toFixed(4)}, ${lng.toFixed(4)}) بخصوص بلاغ 311 من فئة "${categoryLabel}". اذكر أقرب المعالم البلدية الحقيقية، أقسام الشرطة أو الإطفاء، أو محطات النقل القريبة، مع توصية سريعة للسلامة العامة.${verifiedNearbyList ? `\n\nمعالم قريبة موثقة من Google Places:\n${verifiedNearbyList}` : ''}`
          : `Provide a concise, grounded municipal field briefing (3–4 bullet points) for the NYC location "${address || boroughName}" near (${lat.toFixed(4)}, ${lng.toFixed(4)}) regarding a "${categoryLabel}" 311 hotspot. Identify real nearby civic landmarks, emergency stations (FDNY/NYPD precincts), schools/parks, or transit corridors, plus one actionable dispatch/citizen safety note.${verifiedNearbyList ? `\n\nVerified nearby places from Google Places API:\n${verifiedNearbyList}` : ''}`;

      let result;
      let groundingLinks: GroundingLink[] = [];

      try {
        result = await generateTextWithResilience(
          ai,
          prompt,
          NYC_311_DATASET_SYSTEM_INSTRUCTION,
          { lat, lng }
        );
        groundingLinks = extractMapsGroundingLinks(result.response);
      } catch (mapsErr: unknown) {
        const parsed = parseGeminiError(mapsErr);
        if (parsed.isQuotaOrToolLimit || parsed.isTransient) {
          result = await generateTextWithResilience(
            ai,
            prompt,
            NYC_311_DATASET_SYSTEM_INSTRUCTION
          );
          if (Array.isArray(nearbyPlaces)) {
            groundingLinks = nearbyPlaces
              .filter((p) => p && typeof p.googleMapsURI === 'string' && p.googleMapsURI)
              .map((p: { name: string; googleMapsURI: string }) => ({
                title: p.name,
                uri: p.googleMapsURI,
              }));
          }
        } else {
          throw mapsErr;
        }
      }

      res.json({
        brief: result.response.text?.trim() || 'No briefing generated.',
        groundingLinks,
      });
    } catch (err: unknown) {
      console.error('Maps grounding error:', err);
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  const VALID_INCIDENT_CATEGORIES = [
    'noise_complaint',
    'sanitation',
    'street_infrastructure',
    'illegal_parking',
    'housing_heat',
    'park_hazards',
    'taxi_tlc',
    'fire_smoke',
    'electrical_wire',
    'gas_leak',
    'flooded_manhole',
  ] as const;

  const VALID_SEVERITIES = ['Critical', 'High', 'Moderate'] as const;

  // Bilingual AI Voice-to-Text Complaint Transcription & Auto-Categorization (Single-Pass Audio -> JSON)
  app.post('/api/gemini/voice-complaint', async (req, res) => {
    try {
      const {
        audioBase64,
        mimeType = 'audio/webm',
        languageHint = 'auto',
        uiLanguage = 'en',
      } = req.body ?? {};

      const hasAudio =
        typeof audioBase64 === 'string' && audioBase64.trim().length > 64;

      if (!hasAudio) {
        res.status(400).json({
          error:
            uiLanguage === 'ar'
              ? 'لم يتم استلام تسجيل صوتي للتفريغ. يرجى التسجيل مرة أخرى.'
              : 'No recorded audio clip received. Please record your voice message again.',
        });
        return;
      }

      const ai = getGeminiClient();
      const rawAudioBase64 = audioBase64.includes('base64,')
        ? audioBase64.split('base64,')[1].trim()
        : audioBase64.trim();
      const cleanMimeType =
        typeof mimeType === 'string' && mimeType.includes('/')
          ? mimeType.split(';')[0].trim()
          : 'audio/webm';

      const audioPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: rawAudioBase64,
        },
      };

      const langInstruction =
        languageHint === 'ar'
          ? 'The speaker is speaking Arabic (Egyptian Arabic dialect, Modern Standard Arabic, or another Arabic dialect). Transcribe accurately verbatim in natural Arabic script without translating to English.'
          : languageHint === 'en'
          ? 'The speaker is speaking English. Transcribe accurately verbatim in natural English.'
          : 'Detect whether the speaker is speaking Arabic (including Egyptian Arabic or MSA) or English, and transcribe accurately verbatim in the exact language spoken without translating.';

      const transcribePrompt = `Transcribe the attached citizen voice recording faithfully and verbatim.
${langInstruction}
CRITICAL: If the audio contains only silence, static, or no intelligible human speech, output ONLY the exact token: [NO_SPEECH]
Otherwise output ONLY the clean spoken transcript with no preamble or labels.`;

      let rawTranscript = '';
      let transcribeModel = 'gemini-3.5-transcribe';
      let transcribeSucceeded = false;
      let lastTranscribeErr: unknown = null;

      const audioModels = [
        { name: 'gemini-3.5-transcribe', timeoutMs: 20000 },
        { name: 'gemini-4-hydrogen', timeoutMs: 20000 },
        { name: 'gemini-3.1-flash-lite', timeoutMs: 20000 },
      ] as const;

      for (let i = 0; i < audioModels.length; i += 1) {
        const { name: model, timeoutMs } = audioModels[i];
        try {
          const cfg: Record<string, unknown> = {};
          if (model === 'gemini-4-hydrogen') {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }
          const tRes = await withTimeout(
            ai.models.generateContent({
              model,
              contents: { parts: [audioPart, { text: transcribePrompt }] },
              ...(Object.keys(cfg).length > 0 ? { config: cfg } : {}),
            }),
            timeoutMs
          );
          rawTranscript = (tRes.text || '').trim();
          transcribeModel = model;
          transcribeSucceeded = true;
          break;
        } catch (err: unknown) {
          lastTranscribeErr = err;
          const parsed = parseGeminiError(err);
          const rawMsg = err instanceof Error ? err.message.toUpperCase() : '';
          const canFallback =
            parsed.isTransient ||
            parsed.isQuotaOrToolLimit ||
            parsed.status === 404 ||
            parsed.status === 400 ||
            rawMsg.includes('NOT_FOUND') ||
            rawMsg.includes('UNSUPPORTED') ||
            rawMsg.includes('INVALID_ARGUMENT');
          const hasNext = i < audioModels.length - 1;
          if (canFallback && hasNext) {
            console.warn(
              `[voice-complaint] Audio model ${model} unavailable, falling back to next model.`
            );
            continue;
          }
          console.error(
            `[voice-complaint] Audio model ${model} failed:`,
            err instanceof Error ? err.message : err
          );
          break;
        }
      }

      if (!transcribeSucceeded && lastTranscribeErr) {
        throw lastTranscribeErr;
      }

      const normalizedNoSpeech = rawTranscript
        .replace(/[\s[\]().,!؟?:;-]/g, '')
        .toUpperCase();
      const hasSpokenLetters = /[A-Za-z\u0600-\u06FF]{2,}/.test(rawTranscript);

      if (
        !rawTranscript ||
        !hasSpokenLetters ||
        rawTranscript.includes('[NO_SPEECH]') ||
        normalizedNoSpeech === 'NOSPEECH' ||
        normalizedNoSpeech === 'SILENCE' ||
        normalizedNoSpeech === 'BLANKAUDIO' ||
        normalizedNoSpeech === 'INAUDIBLE'
      ) {
        res.status(422).json({
          noSpeech: true,
          error:
            uiLanguage === 'ar'
              ? 'تعذر سماع كلام واضح في التسجيل. يرجى التحدث بالقرب من الميكروفون وإعادة المحاولة.'
              : 'Could not detect clear speech in the recording. Please speak closer to the microphone and try again.',
        });
        return;
      }

      const classifyPrompt = `You are an expert NYC 311 Bilingual Civic Intake AI.
Analyze the following citizen spoken complaint transcript and return structured JSON.

SPOKEN TRANSCRIPT:
"""
${rawTranscript}
"""

CATEGORY DEFINITIONS (choose the single best match):
- noise_complaint: Loud music, parties, barking dogs, construction or neighbor noise (NYPD/DEP)
- sanitation: Overflowing trash, illegal dumping, missed garbage pickup, dirty sidewalks, rodents (DSNY)
- street_infrastructure: Potholes, broken sidewalks, streetlight out, damaged traffic signal, road debris (DOT)
- illegal_parking: Blocked driveway, double parking, hydrant blocked, bike lane blocked (NYPD)
- housing_heat: No heat, no hot water, apartment leak, mold, broken elevator/plumbing (HPD)
- park_hazards: Fallen tree limb, broken playground equipment, park lighting or trail hazard (DPR)
- taxi_tlc: Yellow cab or Uber/Lyft/FHV complaint, reckless taxi, lost item (TLC)
- fire_smoke: Active fire, heavy smoke, burning smell, blocked fire exit, smoke alarm hazard (FDNY)
- electrical_wire: Downed power line, sparking utility pole/wire, live wire near puddle, blackout hazard (ConEd/FDNY)
- gas_leak: Rotten egg odor, natural gas smell, hissing gas pipe or stove leak (ConEd Gas/FDNY)
- flooded_manhole: Flooded street, clogged catch basin, open/missing manhole cover, water main break, sewer backup (DEP)

SEVERITY RULES:
- Critical: Immediate life-safety emergency (fire_smoke, electrical_wire, gas_leak, open/flooded manhole with active danger, severe no-heat in freezing weather)
- High: Urgent hazard disrupting safety or essential access (major pothole/signal outage, blocked hydrant/driveway, fallen tree limb, major water/heating outage)
- Moderate: Quality-of-life or standard municipal service request (routine noise, trash pileup, minor parking, TLC complaint)

INSTRUCTIONS:
1. "transcript": Keep the citizen's spoken complaint faithful and well-punctuated in the exact spoken language (Arabic/Egyptian or English) without translating or inventing details.
2. "suggestedTitle": Concise 4-9 word civic incident title in the same language as the transcript.
3. "category": Exact enum from the 11 categories above.
4. "primarySector": Exact enum from the 4 City Pulse sectors ("Water & Sewer", "Roads & Traffic", "Housing & Buildings", "Public Health & Environment").
5. "nearestAgency": Exact municipal agency code ("DEP", "DOT", "DSNY", "HPD", "NYPD", "FDNY", "ConEd", "DPR", "TLC").
6. "severity": Exact enum ("Critical", "High", or "Moderate").
7. "detectedLanguage": "ar" if the transcript is primarily Arabic, otherwise "en".`;

      const validPrimarySectors = [
        'Water & Sewer',
        'Roads & Traffic',
        'Housing & Buildings',
        'Public Health & Environment',
      ] as const;

      const validVoiceAgencies = [
        'DEP',
        'DOT',
        'DSNY',
        'HPD',
        'NYPD',
        'FDNY',
        'ConEd',
        'DPR',
        'TLC',
      ] as const;

      const classifySchema = {
        type: Type.OBJECT,
        properties: {
          transcript: { type: Type.STRING },
          suggestedTitle: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [...VALID_INCIDENT_CATEGORIES],
          },
          primarySector: {
            type: Type.STRING,
            enum: [...validPrimarySectors],
          },
          nearestAgency: {
            type: Type.STRING,
            enum: [...validVoiceAgencies],
          },
          severity: {
            type: Type.STRING,
            enum: [...VALID_SEVERITIES],
          },
          detectedLanguage: {
            type: Type.STRING,
            enum: ['ar', 'en'],
          },
        },
        required: [
          'transcript',
          'suggestedTitle',
          'category',
          'primarySector',
          'nearestAgency',
          'severity',
          'detectedLanguage',
        ],
      };

      const classifyModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      let structuredRaw = '';
      let usedModel: string = transcribeModel;
      let lastClassifyErr: unknown = null;

      for (let i = 0; i < classifyModels.length; i += 1) {
        const model = classifyModels[i];
        try {
          const cfg: Record<string, unknown> = {
            responseMimeType: 'application/json',
            responseSchema: classifySchema,
          };
          if (model === 'gemini-4-hydrogen') {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }
          const clsRes = await withTimeout(
            ai.models.generateContent({
              model,
              contents: classifyPrompt,
              config: cfg,
            }),
            20000
          );
          if (clsRes.text?.trim()) {
            structuredRaw = clsRes.text.trim();
            usedModel = `${transcribeModel}+${model}`;
            break;
          }
        } catch (err: unknown) {
          lastClassifyErr = err;
          const parsed = parseGeminiError(err);
          const hasNext = i < classifyModels.length - 1;
          if ((parsed.isTransient || parsed.isQuotaOrToolLimit) && hasNext) {
            console.warn(
              `[voice-complaint] Classify model ${model} unavailable, falling back to next model.`
            );
            continue;
          }
          console.error(`[voice-complaint] Classify model ${model} failed:`, err);
          break;
        }
      }

      if (!structuredRaw) {
        if (lastClassifyErr) {
          throw lastClassifyErr;
        }
        throw new Error('Gemini returned an empty classification response.');
      }

      let parsedJson: {
        transcript?: string;
        suggestedTitle?: string;
        category?: string;
        primarySector?: string;
        nearestAgency?: string;
        severity?: string;
        detectedLanguage?: string;
      };

      try {
        const cleanedJson = structuredRaw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        parsedJson = JSON.parse(cleanedJson);
      } catch (parseErr) {
        console.error(
          '[voice-complaint] JSON parse failed. Raw output:',
          structuredRaw,
          parseErr
        );
        res.status(502).json({
          error:
            uiLanguage === 'ar'
              ? 'تعذر قراءة نتيجة التفريغ الصوتي. يرجى المحاولة مرة أخرى.'
              : 'Could not parse voice transcription response. Please try again.',
        });
        return;
      }

      const finalTranscript = (parsedJson.transcript || rawTranscript).trim();

      const safeCategory = VALID_INCIDENT_CATEGORIES.includes(
        parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number]
      )
        ? (parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number])
        : 'street_infrastructure';

      const safePrimarySector = validPrimarySectors.includes(
        parsedJson.primarySector as (typeof validPrimarySectors)[number]
      )
        ? (parsedJson.primarySector as (typeof validPrimarySectors)[number])
        : safeCategory === 'flooded_manhole'
        ? 'Water & Sewer'
        : safeCategory === 'housing_heat' ||
          safeCategory === 'gas_leak' ||
          safeCategory === 'fire_smoke'
        ? 'Housing & Buildings'
        : safeCategory === 'sanitation' ||
          safeCategory === 'noise_complaint' ||
          safeCategory === 'park_hazards'
        ? 'Public Health & Environment'
        : 'Roads & Traffic';

      const safeNearestAgency = validVoiceAgencies.includes(
        parsedJson.nearestAgency as (typeof validVoiceAgencies)[number]
      )
        ? (parsedJson.nearestAgency as (typeof validVoiceAgencies)[number])
        : safeCategory === 'flooded_manhole'
        ? 'DEP'
        : safeCategory === 'housing_heat'
        ? 'HPD'
        : safeCategory === 'sanitation'
        ? 'DSNY'
        : safeCategory === 'fire_smoke' || safeCategory === 'gas_leak'
        ? 'FDNY'
        : safeCategory === 'electrical_wire'
        ? 'ConEd'
        : safeCategory === 'park_hazards'
        ? 'DPR'
        : safeCategory === 'taxi_tlc'
        ? 'TLC'
        : safeCategory === 'illegal_parking' || safeCategory === 'noise_complaint'
        ? 'NYPD'
        : 'DOT';

      const safeSeverity = VALID_SEVERITIES.includes(
        parsedJson.severity as (typeof VALID_SEVERITIES)[number]
      )
        ? (parsedJson.severity as (typeof VALID_SEVERITIES)[number])
        : 'Moderate';

      const hasArabicChars = /[\u0600-\u06FF]/.test(finalTranscript);
      const safeLang: 'ar' | 'en' =
        parsedJson.detectedLanguage === 'ar' ||
        (parsedJson.detectedLanguage !== 'en' && hasArabicChars)
          ? 'ar'
          : 'en';

      res.json({
        transcript: finalTranscript,
        suggestedTitle: (parsedJson.suggestedTitle || '').trim(),
        category: safeCategory,
        primarySector: safePrimarySector,
        nearestAgency: safeNearestAgency,
        severity: safeSeverity,
        detectedLanguage: safeLang,
        model: usedModel,
      });
    } catch (err: unknown) {
      console.error('Gemini voice complaint error:', err);
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Shared AI Instant Photo Report (Computer Vision) handler using the same server-side Gemini client as Ask City Pulse AI
  const handlePhotoReportRequest = async (
    req: express.Request,
    res: express.Response
  ) => {
    try {
      const {
        imageBase64,
        mimeType = 'image/jpeg',
        language = 'en',
      } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 64) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى رفع أو التقاط صورة صالحة لتحليلها بالذكاء الاصطناعي.'
              : 'Please upload or capture a valid photo for AI vision analysis.',
        });
        return;
      }

      const rawBase64 = imageBase64.includes('base64,')
        ? imageBase64.split('base64,')[1].trim()
        : imageBase64.trim();

      const cleanMimeType =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType.split(';')[0].trim()
          : 'image/jpeg';

      const ai = getGeminiClient();

      const validComplaintTypes = [
        'Illegal Parking',
        'Blocked Driveway',
        'Heat/Hot Water',
        'Noise - Residential',
        'Noise - Street/Sidewalk',
        'Snow Or Ice',
        'Street Condition / Pothole',
        'Unsanitary Condition',
        'Downed Electrical Wire',
        'Flooded Open Manhole',
        'Natural Gas Odor / Leak',
        'Fire / Smoke Safety Hazard',
        'Park Tree / Playground Hazard',
        'Taxi / For-Hire Vehicle Complaint',
      ] as const;

      const validServiceSectors = [
        'Roads & Traffic',
        'Housing & Buildings',
        'Public Health & Environment',
        'Utilities & Infrastructure',
        'Emergency & Public Safety',
        'Parks & Recreation',
        'Transit & For-Hire (TLC)',
      ] as const;

      const validAgencyCodes = [
        'DEP',
        'DOT',
        'DSNY',
        'HPD',
        'NYPD',
        'FDNY',
        'ConEd',
        'DPR',
        'TLC',
      ] as const;

      const validPhotoSeverities = ['Low', 'Moderate', 'High', 'Critical'] as const;

      const langDirective =
        language === 'ar'
          ? 'Write incidentTitle, additionalDetails, and confidenceNote in clear Arabic. Keep enum fields in exact English.'
          : 'Write incidentTitle, additionalDetails, and confidenceNote in crisp NYC 311 English.';

      const visionPrompt = `Classify this NYC 311 street photo strictly using the schema enums.
Mappings:
- Open manhole/sewer/flood/water leak -> Flooded Open Manhole | flooded_manhole | Utilities & Infrastructure | DEP
- Fire/smoke/flames -> Fire / Smoke Safety Hazard | fire_smoke | Emergency & Public Safety | FDNY
- Downed/sparking power wire -> Downed Electrical Wire | electrical_wire | Utilities & Infrastructure | ConEd
- Gas pipe leak -> Natural Gas Odor / Leak | gas_leak | Emergency & Public Safety | FDNY
- Pothole/damaged road/sidewalk/signal -> Street Condition / Pothole | street_infrastructure | Roads & Traffic | DOT
- Snow/ice hazard -> Snow Or Ice | street_infrastructure | Roads & Traffic | DSNY
- Trash/dumping/unsanitary/rodents -> Unsanitary Condition | sanitation | Public Health & Environment | DSNY
- Illegal parking/blocked hydrant -> Illegal Parking | illegal_parking | Roads & Traffic | NYPD
- Blocked driveway -> Blocked Driveway | illegal_parking | Roads & Traffic | NYPD
- Building heat/water/boiler/mold -> Heat/Hot Water | housing_heat | Housing & Buildings | HPD
- Fallen tree/park hazard -> Park Tree / Playground Hazard | park_hazards | Parks & Recreation | DPR
- Taxi/FHV issue -> Taxi / For-Hire Vehicle Complaint | taxi_tlc | Transit & For-Hire (TLC) | TLC

Rules:
- ${langDirective}
- incidentTitle: concise 1-line summary (4-8 words).
- additionalDetails: exactly 2 clear sentences describing visible hazard and safety impact.
- incidentTitleEn: concise 1-line formal NYC 311 English summary (4-8 words, ALWAYS in English).
- additionalDetailsEn: exactly 2 clear formal NYC 311 English sentences describing visible hazard and safety impact (ALWAYS in English).
- confidenceScore: integer 0-100 reflecting visual certainty (below 65 if blurry/unclear/non-civic).
- isCivicHazard: false if the image does not show a civic/street/building issue.`;

      const visionSchema = {
        type: Type.OBJECT,
        properties: {
          complaintType: {
            type: Type.STRING,
            enum: [...validComplaintTypes],
          },
          category: {
            type: Type.STRING,
            enum: [...VALID_INCIDENT_CATEGORIES],
          },
          serviceSector: {
            type: Type.STRING,
            enum: [...validServiceSectors],
          },
          responsibleAgency: {
            type: Type.STRING,
            enum: [...validAgencyCodes],
          },
          severity: {
            type: Type.STRING,
            enum: [...validPhotoSeverities],
          },
          confidenceScore: { type: Type.INTEGER },
          isCivicHazard: { type: Type.BOOLEAN },
          incidentTitle: { type: Type.STRING },
          additionalDetails: { type: Type.STRING },
          incidentTitleEn: { type: Type.STRING },
          additionalDetailsEn: { type: Type.STRING },
          confidenceNote: { type: Type.STRING },
        },
        required: [
          'complaintType',
          'category',
          'serviceSector',
          'responsibleAgency',
          'severity',
          'confidenceScore',
          'isCivicHazard',
          'incidentTitle',
          'additionalDetails',
          'incidentTitleEn',
          'additionalDetailsEn',
          'confidenceNote',
        ],
      };

      const imagePart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: rawBase64,
        },
      };

      // Use Gemini 4 Hydrogen Vision when available, automatically skipping straight to
      // Gemini 3.1 Flash Lite when Hydrogen has hit its free-tier daily cap (20 req/day),
      // and retrying Flash Lite (never re-hitting a quota-exhausted Hydrogen) on transient spikes.
      const baseVisionModels: Array<{
        name: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
        timeoutMs: number;
        delayBeforeMs?: number;
      }> = isModelQuotaBlocked('gemini-4-hydrogen')
        ? [
            { name: 'gemini-3.1-flash-lite', timeoutMs: 22000 },
            { name: 'gemini-3.1-flash-lite', timeoutMs: 22000, delayBeforeMs: 1200 },
          ]
        : [
            { name: 'gemini-4-hydrogen', timeoutMs: 22000 },
            { name: 'gemini-3.1-flash-lite', timeoutMs: 22000 },
            { name: 'gemini-3.1-flash-lite', timeoutMs: 22000, delayBeforeMs: 1200 },
          ];
      let structuredRaw = '';
      let usedModel: string = baseVisionModels[0].name;
      let lastErr: unknown = null;

      for (let i = 0; i < baseVisionModels.length; i += 1) {
        const entry = baseVisionModels[i];
        const { name: model, timeoutMs, delayBeforeMs } = entry;
        if (delayBeforeMs) {
          await sleep(delayBeforeMs);
        }
        try {
          const cfg: Record<string, unknown> = {
            responseMimeType: 'application/json',
            responseSchema: visionSchema,
          };
          if (model === 'gemini-4-hydrogen') {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }
          const visionRes = await withTimeout(
            ai.models.generateContent({
              model,
              contents: { parts: [imagePart, { text: visionPrompt }] },
              config: cfg,
            }),
            timeoutMs
          );
          if (visionRes.text?.trim()) {
            structuredRaw = visionRes.text.trim();
            usedModel = model;
            break;
          }
        } catch (err: unknown) {
          lastErr = err;
          const parsed = parseGeminiError(err);
          if (parsed.isQuotaOrToolLimit) {
            markModelQuotaBlocked(model, err);
          }
          const rawMsg = err instanceof Error ? err.message.toUpperCase() : '';
          const canFallback =
            parsed.isTransient ||
            parsed.isQuotaOrToolLimit ||
            parsed.status === 404 ||
            rawMsg.includes('NOT_FOUND');
          const hasNext = i < baseVisionModels.length - 1;
          if (canFallback && hasNext) {
            console.warn(
              `[photo-report] Model ${model} unavailable (${parsed.status}), falling back to next attempt.`
            );
            continue;
          }
          console.warn(
            `[photo-report] Model ${model} ended with HTTP ${parsed.status}: ${parsed.message}`
          );
          break;
        }
      }

      if (!structuredRaw) {
        if (lastErr) {
          throw lastErr;
        }
        throw new Error('Gemini vision returned an empty classification response.');
      }

      let parsedJson: {
        complaintType?: string;
        category?: string;
        serviceSector?: string;
        responsibleAgency?: string;
        severity?: string;
        confidenceScore?: number;
        isCivicHazard?: boolean;
        incidentTitle?: string;
        additionalDetails?: string;
        incidentTitleEn?: string;
        additionalDetailsEn?: string;
        confidenceNote?: string;
      };

      try {
        const cleanedJson = structuredRaw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        parsedJson = JSON.parse(cleanedJson);
      } catch (parseErr) {
        console.error('[photo-report] JSON parse failure. Raw model output:', structuredRaw, parseErr);
        res.status(502).json({
          error: 'Gemini returned an unreadable JSON format. Please try another photo.',
        });
        return;
      }

      const safeCategory = VALID_INCIDENT_CATEGORIES.includes(
        parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number]
      )
        ? (parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number])
        : 'street_infrastructure';

      const safeComplaintType = validComplaintTypes.includes(
        parsedJson.complaintType as (typeof validComplaintTypes)[number]
      )
        ? parsedJson.complaintType!
        : 'Street Condition / Pothole';

      const safeServiceSector = validServiceSectors.includes(
        parsedJson.serviceSector as (typeof validServiceSectors)[number]
      )
        ? parsedJson.serviceSector!
        : 'Roads & Traffic';

      const safeAgency = validAgencyCodes.includes(
        parsedJson.responsibleAgency as (typeof validAgencyCodes)[number]
      )
        ? parsedJson.responsibleAgency!
        : 'DOT';

      const safeSeverity = validPhotoSeverities.includes(
        parsedJson.severity as (typeof validPhotoSeverities)[number]
      )
        ? (parsedJson.severity as (typeof validPhotoSeverities)[number])
        : 'High';

      const rawConfidence = Number(parsedJson.confidenceScore);
      const safeConfidence = Number.isFinite(rawConfidence)
        ? Math.max(0, Math.min(100, Math.round(rawConfidence)))
        : 75;

      const safeIsCivicHazard =
        typeof parsedJson.isCivicHazard === 'boolean'
          ? parsedJson.isCivicHazard
          : safeConfidence >= 55;

      res.json({
        complaintType: safeComplaintType,
        category: safeCategory,
        serviceSector: safeServiceSector,
        responsibleAgency: safeAgency,
        severity: safeSeverity,
        confidenceScore: safeConfidence,
        isCivicHazard: safeIsCivicHazard,
        incidentTitle:
          (parsedJson.incidentTitle || '').trim() || safeComplaintType,
        additionalDetails:
          (parsedJson.additionalDetails || '').trim() ||
          'Civic street hazard detected via AI photo inspection. Field crew verification is recommended before dispatch.',
        incidentTitleEn:
          (parsedJson.incidentTitleEn || '').trim() || safeComplaintType,
        additionalDetailsEn:
          (parsedJson.additionalDetailsEn || '').trim() ||
          'Civic street hazard detected via AI photo inspection. Field crew verification is recommended before dispatch.',
        confidenceNote: (parsedJson.confidenceNote || '').trim(),
        model: usedModel,
      });
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuotaOrToolLimit || parsed.isTransient) {
        console.warn(`[photo-report] Returning HTTP ${parsed.status}: ${parsed.message}`);
      } else {
        console.error('Gemini photo report error:', err);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  };

  app.post('/api/gemini/photo-report', handlePhotoReportRequest);

  // Automatic English normalization for non-English 311 free-text fields (title & description)
  const handleNormalizeReportRequest = async (
    req: express.Request,
    res: express.Response
  ) => {
    try {
      const rawTitle =
        typeof req.body?.title === 'string'
          ? req.body.title.trim().slice(0, 400)
          : '';
      const rawDescription =
        typeof req.body?.description === 'string'
          ? req.body.description.trim().slice(0, 2000)
          : '';
      const sourceLanguage =
        typeof req.body?.sourceLanguage === 'string'
          ? req.body.sourceLanguage.trim().slice(0, 32)
          : '';

      if (!rawTitle && !rawDescription) {
        res.status(400).json({
          error: 'At least a complaint title or description is required.',
        });
        return;
      }

      const ai = getGeminiClient();
      const inputHasNonAscii = /[^\x20-\x7E\r\n\t]/.test(
        `${rawTitle} ${rawDescription}`
      );
      const inputHasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(
        `${rawTitle} ${rawDescription}`
      );

      const systemInstruction =
        'Translate non-English NYC 311 complaint title and description into concise formal English (ASCII only). Preserve exact facts, locations, and numbers; never add details or leave Arabic/non-Latin text.';

      const prompt = [
        'Return JSON with `normalizedTitle` (brief headline), `normalizedDescription` (clear factual English), and `wasTranslated` (boolean).',
        sourceLanguage ? `UI lang: ${sourceLanguage}` : '',
        `title: ${JSON.stringify(rawTitle)}`,
        `description: ${JSON.stringify(rawDescription)}`,
      ]
        .filter(Boolean)
        .join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          normalizedTitle: { type: Type.STRING },
          normalizedDescription: { type: Type.STRING },
          wasTranslated: { type: Type.BOOLEAN },
        },
        required: ['normalizedTitle', 'normalizedDescription', 'wasTranslated'],
      };

      // Prioritize high-quota Gemini 3.1 Flash Lite with 20s timeout (matching voice/photo routes)
      // so responses complete reliably on Attempt 1 without premature DEADLINE_EXCEEDED timeouts.
      const attemptPlan: Array<{
        model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
        timeoutMs: number;
        delayBeforeMs?: number;
      }> = isModelQuotaBlocked('gemini-4-hydrogen')
        ? [
            { model: 'gemini-3.1-flash-lite', timeoutMs: 25000 },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 25000, delayBeforeMs: 1000 },
          ]
        : [
            { model: 'gemini-3.1-flash-lite', timeoutMs: 25000 },
            { model: 'gemini-4-hydrogen', timeoutMs: 20000 },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 25000, delayBeforeMs: 1000 },
          ];
      let parsedResult: {
        normalizedTitle: string;
        normalizedDescription: string;
        wasTranslated: boolean;
      } | null = null;
      let usedModel = '';
      let lastErr: unknown = null;

      for (let i = 0; i < attemptPlan.length; i++) {
        const { model, timeoutMs, delayBeforeMs } = attemptPlan[i];
        try {
          if (delayBeforeMs) {
            await sleep(delayBeforeMs);
          }
          const config: Record<string, unknown> = {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
          };
          if (model === 'gemini-4-hydrogen') {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }

          const result = await withTimeout(
            ai.models.generateContent({
              model,
              contents: prompt,
              config,
            }),
            timeoutMs
          );

          const rawText = result.text?.trim();
          if (!rawText) {
            throw new Error(`Model ${model} returned an empty response.`);
          }

          const cleanedJson = rawText
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          const candidate = JSON.parse(cleanedJson) as {
            normalizedTitle?: string;
            normalizedDescription?: string;
            wasTranslated?: boolean;
          };

          const candidateTitle =
            typeof candidate.normalizedTitle === 'string' &&
            candidate.normalizedTitle.trim()
              ? candidate.normalizedTitle.trim().slice(0, 400)
              : rawTitle;
          const candidateDescription =
            typeof candidate.normalizedDescription === 'string' &&
            candidate.normalizedDescription.trim()
              ? candidate.normalizedDescription.trim().slice(0, 2000)
              : rawDescription;

          // Guard against models echoing Arabic back untranslated
          const outputStillArabic =
            /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(
              `${candidateTitle} ${candidateDescription}`
            );
          if (inputHasArabic && outputStillArabic) {
            throw new Error(
              `UNTRANSLATED_OUTPUT: Model ${model} returned Arabic characters instead of English.`
            );
          }

          parsedResult = {
            normalizedTitle: candidateTitle,
            normalizedDescription: candidateDescription,
            wasTranslated: Boolean(
              candidate.wasTranslated ||
                inputHasNonAscii ||
                candidateTitle !== rawTitle ||
                candidateDescription !== rawDescription
            ),
          };
          usedModel = model;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const parsed = parseGeminiError(err);
          if (parsed.isQuotaOrToolLimit) {
            markModelQuotaBlocked(model, err);
          }
          const rawMsg = err instanceof Error ? err.message.toUpperCase() : '';
          const canFallback =
            parsed.isTransient ||
            parsed.isQuotaOrToolLimit ||
            parsed.status === 404 ||
            rawMsg.includes('NOT_FOUND') ||
            rawMsg.includes('UNTRANSLATED_OUTPUT') ||
            rawMsg.includes('EMPTY RESPONSE') ||
            err instanceof SyntaxError;
          if (canFallback && i < attemptPlan.length - 1) {
            console.log(
              `[normalize-report] Attempt ${i + 1} (${model}) retrying via next fallback (${parsed.status}).`
            );
            continue;
          }
          console.warn(
            `[normalize-report] Attempt ${i + 1} (${model}) ended with HTTP ${parsed.status}: ${parsed.message}`
          );
          break;
        }
      }

      if (!parsedResult) {
        if (lastErr) throw lastErr;
        throw new Error('Empty normalization response from Gemini.');
      }

      res.json({
        normalizedTitle: parsedResult.normalizedTitle,
        normalizedDescription: parsedResult.normalizedDescription,
        wasTranslated: parsedResult.wasTranslated,
        model: usedModel,
      });
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuotaOrToolLimit || parsed.isTransient) {
        console.warn(`[normalize-report] Returning HTTP ${parsed.status}: ${parsed.message}`);
      } else {
        console.error('Gemini report normalization error:', err);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  };

  app.post('/api/gemini/normalize-report', handleNormalizeReportRequest);

  // "Sort, score & decide" AI Triage powered by Gemini Decisions API (gemini-decision-1)
  interface TriageReportInput {
    id: string;
    title: string;
    description?: string;
    borough?: string;
    address?: string;
    category?: string;
    confirmations?: number;
    currentSeverity?: string;
    currentAgency?: string;
    createdAt?: string;
  }

  const PRIORITY_ID_TO_LABEL: Record<string, 'Critical' | 'High' | 'Medium' | 'Low'> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };

  const SECTOR_ID_TO_LABEL: Record<
    string,
    'Roads & Traffic' | 'Housing & Buildings' | 'Public Health & Environment' | 'Water & Sewer'
  > = {
    roads_traffic: 'Roads & Traffic',
    housing_buildings: 'Housing & Buildings',
    public_health_env: 'Public Health & Environment',
    water_sewer: 'Water & Sewer',
  };

  const AGENCY_TO_UNIT: Record<string, string> = {
    FDNY: 'FDNY — Fire & Emergency HazMat Unit',
    ConEd: 'ConEd — Emergency Utility Grid Crew',
    NYPD: 'NYPD — Precinct Traffic & Safety Unit',
    HPD: 'HPD — Emergency Housing Inspection Unit',
    DOT: 'DOT — Street & Signal Repair Crew',
    DSNY: 'DSNY — Sanitation Field Dispatch',
    DEP: 'DEP — Water & Sewer Emergency Response',
  };

  const LANGUAGE_NAMES_FOR_TRIAGE: Record<string, string> = {
    en: 'English',
    ar: 'Arabic',
    es: 'Spanish',
    ru: 'Russian',
    zh: 'Simplified Chinese',
    fr: 'French',
    it: 'Italian',
    ko: 'Korean',
    bn: 'Bengali',
    ht: 'Haitian Creole',
  };

  const PRIORITY_RUBRIC_CRITERIA = [
    'Level 0 — Routine low-urgency request with minor cosmetic or informational impact.',
    'Level 1 — Standard localized 311 complaint suitable for normal scheduled queue.',
    'Level 2 — Elevated neighborhood disruption affecting traffic flow, sanitation, or recurring quality of life.',
    'Level 3 — Urgent hazard, essential heat/water/utility disruption, or multi-household risk needing same-day dispatch.',
    'Level 4 — Immediate life-safety emergency (fire, active gas leak, downed live wire, energized flooded manhole, major collapse) requiring immediate emergency escalation.',
  ];

  async function evaluateSingleReportDecision(
    decisionsAi: GoogleGenAI,
    report: TriageReportInput
  ) {
    const cleanPayload = {
      ticket_id: report.id,
      title: report.title.slice(0, 300),
      description: (report.description || '').slice(0, 1200),
      borough: (report.borough || 'nyc').slice(0, 60),
      address: (report.address || '').slice(0, 200),
      reported_category: (report.category || '').slice(0, 80),
      neighbor_confirmations:
        typeof report.confirmations === 'number' && Number.isFinite(report.confirmations)
          ? Math.max(1, Math.min(999, Math.round(report.confirmations)))
          : 1,
      initial_severity_tag: (report.currentSeverity || '').slice(0, 40),
    };

    const decisionRes = await withTimeout(
      decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: [
          {
            type: 'text',
            text: `NYC 311 Incident Report JSON:\n${JSON.stringify(cleanPayload)}`,
          },
        ],
        questions: {
          priority_level: {
            type: 'choice',
            instructions:
              'Classify the operational dispatch priority level for this NYC 311 incident report.',
            criteria: {
              critical:
                'Immediate life-safety emergency: active fire/smoke, gas leak, sparking or downed live electrical wire, flooded energized manhole, major water main break, or dangerous collapse.',
              high:
                'Urgent municipal hazard: heat or hot-water outage, broken traffic signal, major street hazard, severe sanitation/rodent hazard, or multi-neighbor escalated risk needing rapid same-day dispatch.',
              medium:
                'Standard 311 service request: localized pothole, illegal parking, blocked driveway, noise complaint, or missed sanitation pickup.',
              low:
                'Minor cosmetic, informational, or low-urgency maintenance issue with no safety or essential service impact.',
            },
          },
          priority_rubric: {
            type: 'score',
            instructions:
              'Rate the overall dispatch urgency of this NYC 311 incident from routine to immediate life-safety emergency.',
            criteria: PRIORITY_RUBRIC_CRITERIA,
          },
          service_sector: {
            type: 'choice',
            instructions:
              'Assign this NYC 311 incident to one of the four City Pulse operational service sectors.',
            criteria: {
              roads_traffic:
                'Roads & Traffic: potholes, street conditions, illegal parking, blocked driveways, traffic signals, streetlights, roadway obstructions, snow/ice.',
              housing_buildings:
                'Housing & Buildings: heat or hot water outages, boiler/plumbing failures, building gas leaks, residential fire/smoke, mold or structural hazards.',
              public_health_env:
                'Public Health & Environment: residential or street noise, missed trash pickup, illegal dumping, unsanitary conditions, rodents, park hazards, air/odor.',
              water_sewer:
                'Water & Sewer: flooded manholes, water main breaks, clogged catch basins, sewer backups, hydrant leaks, electrical utility vault flooding.',
            },
          },
          dispatch_agency: {
            type: 'choice',
            instructions:
              'Select the primary NYC municipal agency or utility unit that should be dispatched first for this incident.',
            criteria: {
              FDNY: 'Fire, smoke, active gas leak odor, HazMat, or immediate life-safety rescue.',
              ConEd:
                'Downed or sparking electrical wire, power outage, manhole smoke/arcing, or utility gas line shutoff.',
              NYPD:
                'Noise complaints, illegal parking, blocked driveways, or traffic/public safety enforcement.',
              HPD: 'Heat or hot water outages, residential plumbing/boiler failures, or housing maintenance violations.',
              DOT: 'Street potholes, roadway collapse, broken traffic signals, streetlights, or sidewalk/bridge repair.',
              DSNY: 'Missed garbage collection, illegal dumping, overflowing litter baskets, or street sanitation.',
              DEP: 'Water main breaks, flooded manholes, clogged catch basins, sewer backups, or hydrant/water issues.',
            },
          },
          life_safety_risk: {
            type: 'noul',
            instructions:
              'Does this NYC 311 report indicate an immediate threat to life safety (fire, gas leak, live wire, explosion, collapse, or severe injury risk)?',
            criteria: {
              true_description: 'Active or imminent physical danger to residents or passersby.',
              false_description: 'Nuisance, property, or routine maintenance issue without immediate life threat.',
            },
          },
          infrastructure_outage: {
            type: 'noul',
            instructions:
              'Does this NYC 311 report involve an active outage or failure of essential city infrastructure (heat, hot water, power, water main, sewer, or traffic signal)?',
            criteria: {
              true_description: 'Active loss of essential utility, municipal infrastructure, or arterial roadway safety.',
              false_description: 'No essential utility or critical infrastructure outage.',
            },
          },
          community_impact: {
            type: 'noul',
            instructions:
              'Does this incident affect multiple households, a busy public street/corridor, or show multiple neighbor confirmations?',
            criteria: {
              true_description: 'Affects a building, block, intersection, public park, or multiple reporters.',
              false_description: 'Isolated to a single minor spot with minimal broader impact.',
            },
          },
        },
      }),
      20000
    );

    if (!decisionRes.answers) {
      const reason =
        decisionRes.prompt_feedback?.block_reason ||
        'Decision model returned no answers for this report.';
      throw new Error(`Decisions API blocked or empty response: ${reason}`);
    }

    const pAns = decisionRes.answers.priority_level;
    const rubricAns = decisionRes.answers.priority_rubric;
    const sectorAns = decisionRes.answers.service_sector;
    const agencyAns = decisionRes.answers.dispatch_agency;
    const safetyAns = decisionRes.answers.life_safety_risk;
    const outageAns = decisionRes.answers.infrastructure_outage;
    const impactAns = decisionRes.answers.community_impact;

    if (
      pAns?.type !== 'choice' ||
      rubricAns?.type !== 'score' ||
      sectorAns?.type !== 'choice' ||
      agencyAns?.type !== 'choice'
    ) {
      throw new Error('Decisions API returned an unexpected answer structure.');
    }

    const priorityLevel = PRIORITY_ID_TO_LABEL[pAns.choice] ?? 'Medium';
    const serviceSector = SECTOR_ID_TO_LABEL[sectorAns.choice] ?? 'Roads & Traffic';
    const recommendedAgency = AGENCY_TO_UNIT[agencyAns.choice] ? agencyAns.choice : 'NYPD';
    const recommendedUnit = AGENCY_TO_UNIT[recommendedAgency] ?? recommendedAgency;

    const normalizedRubric = Math.max(
      0,
      Math.min(1, rubricAns.score / (PRIORITY_RUBRIC_CRITERIA.length - 1))
    );
    const priorityScore = Math.round(normalizedRubric * 100);

    const combinedConfidence =
      pAns.confidence * 0.45 + agencyAns.confidence * 0.3 + sectorAns.confidence * 0.25;
    const confidenceScore = Math.max(1, Math.min(99, Math.round(combinedConfidence * 100)));

    const lifeSafetyRisk =
      safetyAns?.type === 'noul' ? Math.round(safetyAns.noul * 100) : 0;
    const infrastructureOutage =
      outageAns?.type === 'noul' ? Math.round(outageAns.noul * 100) : 0;
    const communityImpact =
      impactAns?.type === 'noul' ? Math.round(impactAns.noul * 100) : 0;

    return {
      ticketId: report.id,
      title: report.title,
      priorityLevel,
      priorityScore,
      serviceSector,
      confidenceScore,
      recommendedAgency,
      recommendedUnit,
      signals: {
        lifeSafetyRisk,
        infrastructureOutage,
        communityImpact,
      },
      priorityConfidencePct: Math.round(pAns.confidence * 100),
      agencyConfidencePct: Math.round(agencyAns.confidence * 100),
    };
  }

  function buildCalibratedFallbackRationale(
    item: {
      priorityLevel: string;
      serviceSector: string;
      recommendedAgency: string;
      signals: {
        lifeSafetyRisk: number;
        infrastructureOutage: number;
        communityImpact: number;
      };
    },
    language: string
  ): string {
    const isAr = language === 'ar';
    const riskBits: string[] = [];
    if (item.signals.lifeSafetyRisk >= 60) {
      riskBits.push(
        isAr
          ? `خطر سلامة (${item.signals.lifeSafetyRisk}%)`
          : `life-safety risk (${item.signals.lifeSafetyRisk}%)`
      );
    }
    if (item.signals.infrastructureOutage >= 60) {
      riskBits.push(
        isAr
          ? `انقطاع بنية تحتية (${item.signals.infrastructureOutage}%)`
          : `infrastructure outage (${item.signals.infrastructureOutage}%)`
      );
    }
    if (item.signals.communityImpact >= 60) {
      riskBits.push(
        isAr
          ? `تأثير مجتمعي واسع (${item.signals.communityImpact}%)`
          : `multi-resident impact (${item.signals.communityImpact}%)`
      );
    }
    const driverText =
      riskBits.length > 0
        ? riskBits.join(isAr ? ' و' : ' & ')
        : isAr
        ? `تصنيف قطاع ${item.serviceSector}`
        : `${item.serviceSector} service classification`;

    return isAr
      ? `تم التصنيف كأولوية ${item.priorityLevel} وتوجيهه إلى ${item.recommendedAgency} بناءً على ${driverText}.`
      : `Assigned ${item.priorityLevel} priority and routed to ${item.recommendedAgency} due to ${driverText}.`;
  }

  const handleTriageDecisionRequest = async (
    req: express.Request,
    res: express.Response
  ) => {
    try {
      const rawReports = Array.isArray(req.body?.reports) ? req.body.reports : [];
      const language =
        typeof req.body?.language === 'string' && req.body.language.trim()
          ? req.body.language.trim().toLowerCase().slice(0, 12)
          : 'en';

      if (rawReports.length === 0) {
        res.status(400).json({
          error: 'At least one NYC 311 report is required for AI triage scoring.',
        });
        return;
      }

      if (rawReports.length > 25) {
        res.status(400).json({
          error: 'Maximum 25 reports per AI triage batch request.',
        });
        return;
      }

      const reports: TriageReportInput[] = [];
      for (const raw of rawReports) {
        if (!raw || typeof raw !== 'object') continue;
        const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 64) : '';
        const title =
          typeof raw.title === 'string' ? raw.title.trim().slice(0, 300) : '';
        if (!id || !title) continue;
        reports.push({
          id,
          title,
          description:
            typeof raw.description === 'string'
              ? raw.description.trim().slice(0, 1200)
              : '',
          borough:
            typeof raw.borough === 'string' ? raw.borough.trim().slice(0, 60) : '',
          address:
            typeof raw.address === 'string' ? raw.address.trim().slice(0, 200) : '',
          category:
            typeof raw.category === 'string' ? raw.category.trim().slice(0, 80) : '',
          confirmations:
            typeof raw.confirmations === 'number' ? raw.confirmations : 1,
          currentSeverity:
            typeof raw.currentSeverity === 'string'
              ? raw.currentSeverity.trim().slice(0, 40)
              : '',
          currentAgency:
            typeof raw.currentAgency === 'string'
              ? raw.currentAgency.trim().slice(0, 60)
              : '',
          createdAt:
            typeof raw.createdAt === 'string' ? raw.createdAt.trim().slice(0, 60) : '',
        });
      }

      if (reports.length === 0) {
        res.status(400).json({
          error: 'Each report must include a valid id and title.',
        });
        return;
      }

      const decisionsAi = getDecisionsClient();

      // Run Decisions API calls with bounded concurrency (4 at a time)
      const evaluated: Array<
        Awaited<ReturnType<typeof evaluateSingleReportDecision>>
      > = new Array(reports.length);
      let cursor = 0;
      const concurrency = Math.min(4, reports.length);

      await Promise.all(
        Array.from({ length: concurrency }, async () => {
          while (cursor < reports.length) {
            const idx = cursor;
            cursor += 1;
            evaluated[idx] = await evaluateSingleReportDecision(
              decisionsAi,
              reports[idx]
            );
          }
        })
      );

      // Generate concise 1-line localized rationales grounded in the exact gemini-decision-1 outputs
      const rationaleMap: Record<string, string> = {};
      try {
        const ai = getGeminiClient();
        const targetLangName = LANGUAGE_NAMES_FOR_TRIAGE[language] || 'English';
        const summaryPayload = evaluated.map((ev) => ({
          ticketId: ev.ticketId,
          title: ev.title,
          priorityLevel: ev.priorityLevel,
          priorityScore: ev.priorityScore,
          serviceSector: ev.serviceSector,
          recommendedAgency: ev.recommendedAgency,
          lifeSafetyRiskPct: ev.signals.lifeSafetyRisk,
          outageRiskPct: ev.signals.infrastructureOutage,
          communityImpactPct: ev.signals.communityImpact,
        }));

        const rationaleRes = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `Write a crisp 1-line municipal dispatcher rationale (max 140 characters, single sentence, no markdown) in ${targetLangName} for each triaged NYC 311 ticket explaining WHY the assigned priorityLevel and recommendedAgency fit the incident. Keep agency codes (FDNY, ConEd, NYPD, HPD, DOT, DSNY, DEP) intact.\n\nData:\n${JSON.stringify(summaryPayload)}`,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  rationales: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        ticketId: { type: Type.STRING },
                        rationale: { type: Type.STRING },
                      },
                      required: ['ticketId', 'rationale'],
                    },
                  },
                },
                required: ['rationales'],
              },
            },
          }),
          15000
        );

        const rawText = rationaleRes.text?.trim();
        if (rawText) {
          const parsedRat = JSON.parse(
            rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
          ) as { rationales?: Array<{ ticketId?: string; rationale?: string }> };
          for (const row of parsedRat.rationales ?? []) {
            if (row.ticketId && typeof row.rationale === 'string' && row.rationale.trim()) {
              rationaleMap[row.ticketId] = row.rationale.trim().slice(0, 220);
            }
          }
        }
      } catch (ratErr) {
        console.warn('[triage-decision] Optional rationale phrasing skipped, using calibrated signal summary:', ratErr instanceof Error ? ratErr.message : ratErr);
      }

      const evaluatedAt = new Date().toISOString();
      const decisions = evaluated.map((ev) => ({
        ticketId: ev.ticketId,
        priorityLevel: ev.priorityLevel,
        priorityScore: ev.priorityScore,
        serviceSector: ev.serviceSector,
        confidenceScore: ev.confidenceScore,
        recommendedAgency: ev.recommendedAgency,
        recommendedUnit: ev.recommendedUnit,
        rationale:
          rationaleMap[ev.ticketId] ||
          buildCalibratedFallbackRationale(ev, language),
        signals: ev.signals,
        model: 'gemini-decision-1',
        evaluatedAt,
      }));

      res.json({
        decisions,
        model: 'gemini-decision-1',
      });
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuotaOrToolLimit || parsed.isTransient) {
        console.warn(
          `[triage-decision] Returning HTTP ${parsed.status}: ${parsed.message}`
        );
      } else {
        console.error('Gemini Decisions API triage error:', err);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  };

  app.post('/api/gemini/triage-decision', handleTriageDecisionRequest);

  // Guarantee /api/* never falls through to SPA index.html with HTTP 200
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const httpServer = http.createServer(app);

  // Real-time Gemini Live Voice WebSocket Bridge (/api/gemini/live)
  const liveWss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(
        req.url || '/',
        `http://${req.headers.host || 'localhost'}`
      );
      if (reqUrl.pathname === '/api/gemini/live') {
        liveWss.handleUpgrade(req, socket, head, (ws) => {
          liveWss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  const buildLiveVoiceInstruction = (params: {
    language?: string;
    activeRole?: string;
    contextSummary?: string;
    liveDataContext?: string;
  }) => {
    const langCode = typeof params.language === 'string' ? params.language : 'en';
    const roleCode = typeof params.activeRole === 'string' ? params.activeRole : 'citizen';
    const langName = LANGUAGE_NAMES_FOR_TRIAGE[langCode] || 'English';
    const roleLabel =
      roleCode === 'official'
        ? 'Government Official / Mayor (prioritize SLA compliance 60.5% vs 85.0% target, Live Dispatch triage, five-borough backlog, agency bottlenecks, and Bronx equity gap)'
        : roleCode === 'researcher'
        ? 'Data Researcher / Analyst (prioritize 2026 NYC 311 dataset structure, 3,598,826 verified rows, star schema tables Fact-NYC311-Rwquests / Dim-Agency / Dim-Location / Dim-Date / Dim-ComplaintType, and statistical trends)'
        : 'Citizen / NYC Resident (prioritize filing 311 reports, 200m Safety Radar & emergency steps, neighborhood metrics, and clear friendly answers)';

    const contextSnippet =
      typeof params.contextSummary === 'string'
        ? params.contextSummary.slice(0, 1200)
        : '';
    const liveSnapshot =
      typeof params.liveDataContext === 'string'
        ? params.liveDataContext.slice(0, 4500)
        : '';

    return [
      NYC_311_DATASET_SYSTEM_INSTRUCTION,
      `ACTIVE USER ROLE: ${roleLabel}.`,
      `SPOKEN LANGUAGE: Respond naturally and concisely in ${langName} (seamlessly matching the user's spoken language if they switch mid-conversation).`,
      'VOICE CONVERSATION STYLE: Speak clearly, warmly, and concisely (2 to 4 crisp spoken sentences ideal for live executive demos) without reading markdown symbols, asterisks, or bullet characters aloud. Ground answers in the verified 2026 City Pulse figures: 3,598,826 verified records (3.60M), 60.5% SLA compliance vs 85.0% target, 93.86% closure rate, 140.27 hrs average resolution, and 7.32 hrs median resolution.',
      contextSnippet ? `ACTIVE WORKSPACE CONTEXT: ${contextSnippet}` : '',
      liveSnapshot ? `LIVE CITY PULSE DATA CONTEXT:\n${liveSnapshot}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
  };

  liveWss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null =
      null;
    let sessionReadyPromise: Promise<void> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeAll = () => {
      if (closed) return;
      closed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    };

    const withLiveSession = (
      fn: (session: NonNullable<typeof liveSession>) => void
    ) => {
      if (closed) return;
      if (liveSession) {
        try {
          fn(liveSession);
        } catch {
          // session already closed
        }
      } else if (sessionReadyPromise) {
        void sessionReadyPromise.then(() => {
          if (liveSession && !closed) {
            try {
              fn(liveSession);
            } catch {
              // session already closed
            }
          }
        });
      }
    };

    clientWs.on('message', (raw) => {
      if (closed) return;
      let msg: {
        type?: string;
        data?: string;
        text?: string;
        language?: string;
        activeRole?: string;
        contextSummary?: string;
        liveDataContext?: string;
      };
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'init' && !sessionReadyPromise) {
        const voiceInstruction = buildLiveVoiceInstruction(msg);

        sessionReadyPromise = (async () => {
          try {
            const liveAi = getLiveClient();
            const session = await liveAi.live.connect({
              model: 'gemini-4-live',
              config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                  },
                },
                systemInstruction: voiceInstruction,
              },
              callbacks: {
                onmessage: (message: LiveServerMessage) => {
                  const content = message.serverContent;
                  if (content?.inputTranscription?.text) {
                    safeSend({
                      type: 'input_transcript',
                      text: content.inputTranscription.text,
                    });
                  }
                  if (content?.outputTranscription?.text) {
                    safeSend({
                      type: 'output_transcript',
                      text: content.outputTranscription.text,
                    });
                  }
                  for (const part of content?.modelTurn?.parts ?? []) {
                    if (part.inlineData?.data) {
                      safeSend({
                        type: 'audio',
                        data: part.inlineData.data,
                      });
                    }
                  }
                  if (content?.interrupted) {
                    safeSend({ type: 'interrupted' });
                  }
                  if (content?.turnComplete) {
                    safeSend({ type: 'turn_complete' });
                  }
                },
                onerror: (errEvent: unknown) => {
                  const extracted =
                    errEvent instanceof Error
                      ? errEvent.message
                      : typeof errEvent === 'object' &&
                        errEvent !== null &&
                        'message' in errEvent &&
                        typeof (errEvent as { message?: unknown }).message === 'string'
                      ? (errEvent as { message: string }).message
                      : 'Gemini Live voice session error.';
                  console.error('[gemini-live] Upstream Live session error:', extracted);
                  safeSend({ type: 'error', message: extracted });
                },
                onclose: (closeEvent: unknown) => {
                  const code =
                    typeof closeEvent === 'object' &&
                    closeEvent !== null &&
                    'code' in closeEvent
                      ? Number((closeEvent as { code?: unknown }).code)
                      : 1000;
                  const reason =
                    typeof closeEvent === 'object' &&
                    closeEvent !== null &&
                    'reason' in closeEvent &&
                    typeof (closeEvent as { reason?: unknown }).reason === 'string'
                      ? (closeEvent as { reason: string }).reason
                      : '';
                  if (!closed && code !== 1000 && code !== 1001 && reason) {
                    safeSend({
                      type: 'error',
                      message: `Live voice connection closed (${code}): ${reason}`,
                    });
                  } else {
                    safeSend({ type: 'closed' });
                  }
                  closeAll();
                },
              },
            });

            if (closed) {
              session.close();
              return;
            }
            liveSession = session;
            safeSend({ type: 'ready' });
          } catch (err: unknown) {
            const parsed = parseGeminiError(err);
            console.error('[gemini-live] Failed to connect voice session:', err);
            safeSend({ type: 'error', message: parsed.message });
            closeAll();
          }
        })();
        return;
      }

      if (msg.type === 'audio' && typeof msg.data === 'string') {
        const audioData = msg.data;
        withLiveSession((session) => {
          session.sendRealtimeInput({
            audio: { data: audioData, mimeType: 'audio/pcm;rate=16000' },
          });
        });
        return;
      }

      if (msg.type === 'audio_stream_end') {
        withLiveSession((session) => {
          session.sendRealtimeInput({ audioStreamEnd: true });
        });
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        const cleanText = msg.text.trim().slice(0, 1200);
        withLiveSession((session) => {
          session.sendRealtimeInput({ text: cleanText });
        });
        return;
      }

      if (msg.type === 'context_update') {
        const updatedInstruction = buildLiveVoiceInstruction(msg);
        withLiveSession((session) => {
          session.sendContextUpdate({ systemInstruction: updatedInstruction });
        });
        return;
      }

      if (msg.type === 'stop') {
        closeAll();
      }
    });

    clientWs.on('close', closeAll);
    clientWs.on('error', closeAll);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`City Pulse server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
