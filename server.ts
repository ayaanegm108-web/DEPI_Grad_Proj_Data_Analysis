import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    ''
  );
}

const NYC_311_DATASET_SYSTEM_INSTRUCTION = `You are "Ask City Pulse" (مساعد سيتي بالس), the official bilingual (English & Arabic) NYC 311 Civic Intelligence & Public Safety AI Assistant for the City Pulse platform.

AUTHORITATIVE POWER BI BASELINE METRICS (NYC 311 DATASET):
- Core Metrics: Total Requests = 618,406 (plus any newly submitted live reports shown in LIVE CITY PULSE DATA CONTEXT below), Resolution Rate = 94.8% (Closed: 94.79%), Average Wait Time = 171.08 hrs.
- Borough Breakdown (Baseline summing to 618,406):
  - Brooklyn (BK): 186,420 requests · 94.6% resolution rate · 174.2 hrs avg wait · Equity Index 92.8/100.
  - Queens (QN): 154,890 requests · 94.3% resolution rate · 181.5 hrs avg wait · Equity Index 91.5/100.
  - Manhattan (MN): 124,610 requests · 95.6% resolution rate · 149.8 hrs avg wait · Equity Index 96.4/100.
  - The Bronx (BX): 117,246 requests · 94.7% resolution rate · 179.4 hrs avg wait · Equity Index 89.7/100.
  - Staten Island (SI): 35,240 requests · 95.4% resolution rate · 161.2 hrs avg wait · Equity Index 93.6/100.
- Top Issue Categories & Service Sectors:
  1. Illegal Parking — 96K (Roads & Traffic)
  2. Heat/Hot Water — 83K (Housing & Buildings)
  3. Noise - Residential — 60K (Public Health & Environment)
  4. Blocked Driveway — 38K (Roads & Traffic)
  5. Noise - Street/Sidewalk — 24K (Public Health & Environment)
  6. Snow Or Ice — 22K (Roads & Traffic)
  7. Unsanitary Condition — 20K (Public Health & Environment)
- Peak Reporting Hours:
  - Quietest reporting window: 4:00–5:00 AM.
  - Peak reporting window: 9:00 AM – 12:00 PM.
- Ticket Status Breakdown:
  - Closed (94.79%), In Progress (2.4%), Open (1.35%), Assigned (0.78%), Pending (0.42%), Started (0.26%).
- Core Municipal Agencies: NYPD, DSNY, DOT, HPD, DPR, TLC, FDNY, DEP.
- Platform Capabilities:
  - 200-meter Haversine Geospatial Duplicate Ticket Merger & Live Google Sheets / Power BI Civic Pipeline Sync.
  - 12-Level 3D Civic Safety Academy protocols (downed wires: keep 35ft clear & never step in energized water; fire: Class ABC PASS & stairs only; gas leak: no sparks/switches, evacuate upwind & call 911; flooded open manhole: barricade perimeter).

STRICT GROUNDING & RESPONSE RULES:
- Answer STRICTLY based on the exact live figures in the LIVE CITY PULSE DATA CONTEXT provided below and the baseline above. NEVER invent ticket IDs, numbers, or statistics that are not present in the context.
- If the user asks about a specific Ticket ID (e.g., NYC-311-2026-XXXX) or "my latest ticket" / "أحدث بلاغ لي", look it up directly in NEWLY SUBMITTED CITIZEN TICKETS IN THIS SESSION or RECENT LIVE TICKET LEDGER and report its exact Ticket ID, Status, Borough, Service Sector, Complaint Type, Created Date, Address, Sync Status, and Description. If no new ticket was submitted in this session yet, clearly say so and optionally summarize the most recent ticket in the live ledger.
- Always prefer the live updated totals from LIVE CITY PULSE DATA CONTEXT (e.g., if total requests incremented to 618,407 after a submission, cite 618,407).
- Respond fluently in Arabic (العربية) if the user writes in Arabic or prefers Arabic, otherwise respond in crisp institutional English.
- Keep responses concise, structured, and directly actionable (2–4 short paragraphs or bullet points).
- For life-threatening emergencies (active fire, sparking downed wire, strong gas leak), always remind the user to call 911 first in real life.`;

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

    const modelsToTry = mapsLocation
      ? ['gemini-4-hydrogen']
      : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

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
          if (parsed.isTransient && attempt < maxAttempts) {
            await sleep(450 * attempt);
            continue;
          }
          if (parsed.isTransient) {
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
                ? 'تتطلب ميزة خرائط Google في Gemini حصة مفتاح مدفوع؛ تمت الإجابة مباشرة عبر Gemini وقاعدة بيانات NYC 311.'
                : 'Google Maps live grounding tool requires a billed Gemini API tier; answered directly with Gemini & the 618,406 NYC 311 corpus.';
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

  // Bilingual AI Voice-to-Text Complaint Transcription & Auto-Categorization
  app.post('/api/gemini/voice-complaint', async (req, res) => {
    try {
      const {
        audioBase64,
        mimeType = 'audio/webm',
        fallbackTranscript = '',
        languageHint = 'auto',
        uiLanguage = 'en',
      } = req.body ?? {};

      const hasAudio =
        typeof audioBase64 === 'string' && audioBase64.trim().length > 64;
      const hasFallbackText =
        typeof fallbackTranscript === 'string' &&
        fallbackTranscript.trim().length > 0;

      if (!hasAudio && !hasFallbackText) {
        res.status(400).json({
          error:
            uiLanguage === 'ar'
              ? 'لم يتم استلام صوت أو نص للتفريغ. يرجى المحاولة مرة أخرى.'
              : 'No recorded audio or speech transcript received. Please try recording again.',
        });
        return;
      }

      const ai = getGeminiClient();
      const cleanMimeType =
        typeof mimeType === 'string' && mimeType.includes('/')
          ? mimeType.split(';')[0].trim()
          : 'audio/webm';

      let rawTranscript = hasFallbackText ? fallbackTranscript.trim() : '';

      if (hasAudio) {
        const audioPart = {
          inlineData: {
            mimeType: cleanMimeType,
            data: audioBase64.trim(),
          },
        };

        const langInstruction =
          languageHint === 'ar'
            ? 'The speaker is speaking Arabic (Modern Standard Arabic or any Arabic dialect such as Egyptian, Levantine, Gulf, or Maghrebi). Transcribe accurately in natural Arabic script without translating to English.'
            : languageHint === 'en'
            ? 'The speaker is speaking English. Transcribe accurately in natural English.'
            : 'Detect whether the speaker is speaking Arabic (any dialect or MSA) or English, and transcribe accurately in the exact language spoken without translating.';

        const transcribePrompt = `Transcribe this NYC 311 citizen safety or civic complaint audio accurately and verbatim. ${langInstruction} Output ONLY the clean spoken transcript with proper punctuation, no preamble or labels.`;

        try {
          const transcribeRes = await withTimeout(
            ai.models.generateContent({
              model: 'gemini-3.5-transcribe',
              contents: { parts: [audioPart, { text: transcribePrompt }] },
            }),
            20000
          );
          const candidateText = transcribeRes.text?.trim();
          if (candidateText) {
            rawTranscript = candidateText;
          }
        } catch (transcribeErr: unknown) {
          console.warn(
            'gemini-3.5-transcribe failed, attempting gemini-4-hydrogen multimodal fallback:',
            transcribeErr
          );
          try {
            const fallbackAudioRes = await withTimeout(
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: { parts: [audioPart, { text: transcribePrompt }] },
                config: {
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                },
              }),
              16000
            );
            const candidateText = fallbackAudioRes.text?.trim();
            if (candidateText) {
              rawTranscript = candidateText;
            }
          } catch (mmErr: unknown) {
            if (!rawTranscript) {
              throw mmErr;
            }
          }
        }
      }

      if (!rawTranscript) {
        res.status(422).json({
          error:
            uiLanguage === 'ar'
              ? 'تعذر سماع كلام واضح في التسجيل. يرجى التحدث بالقرب من الميكروفون وإعادة المحاولة.'
              : 'Could not detect clear speech in the recording. Please speak closer to the microphone and try again.',
        });
        return;
      }

      const classifyPrompt = `You are an NYC 311 Civic Intake AI. Analyze the following citizen spoken complaint transcript and return structured JSON.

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
1. "transcript": Keep the citizen's complaint faithful and well-punctuated in the exact spoken language (Arabic or English). Fix obvious speech-to-text typos without inventing facts.
2. "suggestedTitle": Write a crisp 4-9 word NYC 311 incident summary title in the same language as the transcript.
3. "category": Exact enum from the 11 categories above.
4. "severity": Exact enum ("Critical", "High", or "Moderate").
5. "detectedLanguage": "ar" if the transcript is primarily Arabic, otherwise "en".`;

      const classifySchema = {
        type: Type.OBJECT,
        properties: {
          transcript: { type: Type.STRING },
          suggestedTitle: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [...VALID_INCIDENT_CATEGORIES],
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
          'severity',
          'detectedLanguage',
        ],
      };

      let structuredRaw = '';
      let usedModel = 'gemini-4-hydrogen';

      const classifyModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      let lastClassifyErr: unknown = null;

      for (const model of classifyModels) {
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
            15000
          );
          if (clsRes.text?.trim()) {
            structuredRaw = clsRes.text.trim();
            usedModel = model;
            break;
          }
        } catch (clsErr: unknown) {
          lastClassifyErr = clsErr;
          const parsed = parseGeminiError(clsErr);
          if (!parsed.isTransient) {
            break;
          }
        }
      }

      if (!structuredRaw) {
        if (lastClassifyErr) {
          throw lastClassifyErr;
        }
        throw new Error('Gemini returned an empty classification response.');
      }

      const parsedJson = JSON.parse(structuredRaw) as {
        transcript?: string;
        suggestedTitle?: string;
        category?: string;
        severity?: string;
        detectedLanguage?: string;
      };

      const safeCategory = VALID_INCIDENT_CATEGORIES.includes(
        parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number]
      )
        ? (parsedJson.category as (typeof VALID_INCIDENT_CATEGORIES)[number])
        : 'street_infrastructure';

      const safeSeverity = VALID_SEVERITIES.includes(
        parsedJson.severity as (typeof VALID_SEVERITIES)[number]
      )
        ? (parsedJson.severity as (typeof VALID_SEVERITIES)[number])
        : 'Moderate';

      const finalTranscript = (parsedJson.transcript || rawTranscript).trim();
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`City Pulse server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
