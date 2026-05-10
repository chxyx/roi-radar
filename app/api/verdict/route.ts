/**
 * app/api/verdict/route.ts
 *
 * POST /api/verdict — Generates LLM tactical verdicts for each event via the
 * Gemini API, with sequential batch processing, rate limiting, and fallback
 * handling.
 *
 * Task 5.1
 * Requirements: 7.1–7.7, 14.3, 14.5, 14.6
 */

import { requireGeminiApiKey } from '@/lib/env';
import type { EventDossier } from '@/types/EventDossier';

const GEMINI_MODEL = 'gemini-1.5-flash';
const BATCH_SIZE = 3;
const BATCH_DELAY_MS = 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const VERDICT_UNAVAILABLE = 'Verdict unavailable.';

/**
 * Builds the prompt for a given event dossier.
 */
function buildPrompt(event: EventDossier): string {
  return `You are a cynical but brilliant Bangalore startup insider. 
Generate exactly ONE sentence (max 20 words) tactical verdict for this event.
Be darkly humorous. Reference real Bangalore startup culture.

Event: ${event.event_name}
Host: ${event.host_name}
Type: ${event.event_type}
VCs attending: ${event.vc_count}
Prize: ₹${event.prize_pool}
Location: ${event.location_neighborhood}

Format: "Verdict: [your sentence]"`;
}

/**
 * Extracts the verdict text from the model response text.
 * Returns VERDICT_UNAVAILABLE if the text is empty or >20 words.
 */
function extractVerdict(rawText: string): string {
  // Look for "Verdict: " prefix and extract what follows
  const match = rawText.match(/Verdict:\s*(.+)/i);
  const verdictText = match ? match[1].trim() : rawText.trim();

  if (!verdictText) {
    return VERDICT_UNAVAILABLE;
  }

  // Count words — split on whitespace, filter empty strings
  const wordCount = verdictText.split(/\s+/).filter(Boolean).length;
  if (wordCount > 20) {
    return VERDICT_UNAVAILABLE;
  }

  return verdictText;
}

/**
 * Calls the Gemini API for a single event with a 10-second timeout.
 * Returns the verdict string, or VERDICT_UNAVAILABLE on any failure.
 */
async function fetchVerdict(event: EventDossier, apiKey: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: buildPrompt(event) }],
          },
        ],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 60,
        },
      }),
      signal: controller.signal,
      }
    );

    // Handle upstream auth errors (Requirement 14.6)
    if (response.status === 401 || response.status === 403) {
      console.error('[roi-radar] Gemini API authentication failure.');
      return VERDICT_UNAVAILABLE;
    }

    if (!response.ok) {
      console.error(`[roi-radar] Gemini API returned HTTP ${response.status} for event "${event.event_name}".`);
      return VERDICT_UNAVAILABLE;
    }

    let data: {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };
    try {
      data = await response.json();
    } catch {
      console.error(`[roi-radar] Gemini API returned non-JSON response for event "${event.event_name}".`);
      return VERDICT_UNAVAILABLE;
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    return extractVerdict(rawText);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      console.error(`[roi-radar] Gemini API timed out for event "${event.event_name}".`);
    } else {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[roi-radar] Gemini API error for event "${event.event_name}": ${message}`);
    }
    return VERDICT_UNAVAILABLE;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Waits for the specified number of milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request): Promise<Response> {
  // --- API key guard (Requirements 14.5, 7.7) ---
  const keyOrResponse = requireGeminiApiKey();
  if (keyOrResponse instanceof Response) return keyOrResponse;
  const apiKey: string = keyOrResponse;

  // --- Parse request body ---
  let body: { events?: EventDossier[] };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  const events: EventDossier[] = Array.isArray(body?.events) ? body.events : [];

  // --- Process events in sequential batches of ≤ 3 (Requirement 7.3) ---
  const enrichedEvents: EventDossier[] = [...events];

  for (let batchStart = 0; batchStart < enrichedEvents.length; batchStart += BATCH_SIZE) {
    // Wait ≥ 1 second between batches (not before the first batch)
    if (batchStart > 0) {
      await sleep(BATCH_DELAY_MS);
    }

    const batchEnd = Math.min(batchStart + BATCH_SIZE, enrichedEvents.length);

    // Process each event in the current batch sequentially (Requirements 7.3, 7.4)
    for (let i = batchStart; i < batchEnd; i++) {
      const verdict = await fetchVerdict(enrichedEvents[i], apiKey);
      enrichedEvents[i] = { ...enrichedEvents[i], llm_verdict: verdict };
    }
  }

  // --- Return enriched array (Requirement 7.1) ---
  return Response.json({ events: enrichedEvents });
}
