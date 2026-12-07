import { Language } from '../types';

export interface NormalizedReportText {
  title: string;
  description: string;
  wasTranslated: boolean;
  fellBack: boolean;
  fallbackReason?: string;
}

const NON_ASCII_RE = /[^\x20-\x7E\r\n\t]/;
const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const NON_ENGLISH_LATIN_RE =
  /(?:^|[\s.,!?;:])(?:calle|agua|fuga|basura|ruido|peligro|edificio|roto|rota|alcantarilla|bache|sin\s+agua|sin\s+calefaccion|hay\s+un|en\s+la|en\s+el|del\s+edificio|fuite|rue|immeuble|bruit|dans\s+la|sur\s+la|chauffage|acqua|strada|rumore|pericolo|rifiuti|dlo|lari|bri|danje|fatra)(?:$|[\s.,!?;:])/i;

export function needsEnglishNormalization(
  rawTitle: string,
  rawDescription: string,
  uiLanguage?: Language
): boolean {
  const combined = `${rawTitle} ${rawDescription}`.trim();
  if (!combined) return false;
  if (NON_ASCII_RE.test(combined)) return true;
  if (uiLanguage && uiLanguage !== 'en') return true;
  if (NON_ENGLISH_LATIN_RE.test(combined)) return true;
  return false;
}

async function postNormalizeEndpoint(
  endpoint: string,
  body: Record<string, unknown>,
  signal: AbortSignal
): Promise<{
  ok: boolean;
  status: number;
  contentType: string;
  rawText: string;
}> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify(body),
  });
  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();
  return { ok: res.ok, status: res.status, contentType, rawText };
}

function isHtmlResponse(contentType: string, rawText: string): boolean {
  return (
    !contentType.toLowerCase().includes('application/json') &&
    rawText.trim().startsWith('<')
  );
}

/**
 * Translates / standardizes non-English 311 free-text fields (title & description)
 * into concise, formal English via the server-side Gemini endpoint right before
 * constructing the outgoing Google Sheets payload.
 *
 * Guarantees a safe non-blocking fallback to the original text if translation fails
 * or times out, while logging an explicit console.warn with the exact error reason.
 */
export async function normalizeReportTextToEnglish(
  rawTitle: string,
  rawDescription: string,
  uiLanguage?: Language
): Promise<NormalizedReportText> {
  const trimmedTitle = rawTitle.trim();
  const trimmedDescription = rawDescription.trim();

  const makeFallback = (reason?: string): NormalizedReportText => {
    if (reason) {
      console.warn(
        `[311 English Normalization] Falling back to original report text. Reason: ${reason}`,
        {
          uiLanguage: uiLanguage ?? 'unknown',
          hadNonAscii: NON_ASCII_RE.test(`${trimmedTitle} ${trimmedDescription}`),
        }
      );
    }
    return {
      title: trimmedTitle,
      description: trimmedDescription,
      wasTranslated: false,
      fellBack: Boolean(reason),
      fallbackReason: reason,
    };
  };

  if (!needsEnglishNormalization(trimmedTitle, trimmedDescription, uiLanguage)) {
    return makeFallback();
  }

  const controller = new AbortController();
  const timeoutMs = 32000;
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const requestBody = {
    mode: 'normalize-report',
    title: trimmedTitle,
    description: trimmedDescription,
    sourceLanguage: uiLanguage ?? '',
  };

  try {
    let attempt = await postNormalizeEndpoint(
      '/api/gemini/normalize-report',
      requestBody,
      controller.signal
    );

    // Resilience fallback matching photo-report: if the dedicated route returns 404 or HTML,
    // route through /api/gemini/chat with mode: 'normalize-report'.
    if (
      attempt.status === 404 ||
      isHtmlResponse(attempt.contentType, attempt.rawText)
    ) {
      console.warn(
        `[311 English Normalization] Primary route /api/gemini/normalize-report returned HTTP ${attempt.status} (${attempt.contentType || 'unknown content-type'}). Retrying via /api/gemini/chat.`
      );
      attempt = await postNormalizeEndpoint(
        '/api/gemini/chat',
        requestBody,
        controller.signal
      );
    }

    if (isHtmlResponse(attempt.contentType, attempt.rawText)) {
      return makeFallback(
        `Server returned HTML instead of JSON (HTTP ${attempt.status}). Ensure backend server is running updated /api/gemini/normalize-report route.`
      );
    }

    let data: {
      normalizedTitle?: string;
      normalizedDescription?: string;
      wasTranslated?: boolean;
      model?: string;
      error?: string;
    } = {};

    try {
      data = JSON.parse(attempt.rawText);
    } catch (parseErr) {
      return makeFallback(
        `Failed to parse JSON response (HTTP ${attempt.status}): ${
          parseErr instanceof Error ? parseErr.message : String(parseErr)
        } | Preview: ${attempt.rawText.slice(0, 180)}`
      );
    }

    if (!attempt.ok) {
      return makeFallback(
        `HTTP ${attempt.status} from Gemini normalization API: ${
          data.error || attempt.rawText.slice(0, 200) || 'Unknown server error'
        }`
      );
    }

    const normalizedTitle =
      typeof data.normalizedTitle === 'string' && data.normalizedTitle.trim()
        ? data.normalizedTitle.trim()
        : trimmedTitle;
    const normalizedDescription =
      typeof data.normalizedDescription === 'string' &&
      data.normalizedDescription.trim()
        ? data.normalizedDescription.trim()
        : trimmedDescription;

    const inputHadArabic = ARABIC_SCRIPT_RE.test(
      `${trimmedTitle} ${trimmedDescription}`
    );
    const outputStillHasArabic = ARABIC_SCRIPT_RE.test(
      `${normalizedTitle} ${normalizedDescription}`
    );

    if (inputHadArabic && outputStillHasArabic) {
      console.warn(
        '[311 English Normalization] Model returned response that still contains Arabic script.',
        {
          model: data.model,
          normalizedTitle,
          normalizedDescription,
        }
      );
    }

    const changed =
      normalizedTitle !== trimmedTitle ||
      normalizedDescription !== trimmedDescription;

    return {
      title: normalizedTitle,
      description: normalizedDescription,
      wasTranslated: Boolean(data.wasTranslated || changed),
      fellBack: false,
    };
  } catch (err: unknown) {
    const isAbort =
      err instanceof DOMException
        ? err.name === 'AbortError'
        : err instanceof Error && err.name === 'AbortError';
    const reason = isAbort
      ? `Client request timed out after ${timeoutMs}ms (AbortError)`
      : err instanceof Error
      ? `${err.name}: ${err.message}`
      : String(err);
    return makeFallback(reason);
  } finally {
    window.clearTimeout(timeoutId);
  }
}
