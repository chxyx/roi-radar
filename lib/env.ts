/**
 * lib/env.ts
 *
 * Server-side environment variable access for ROI Radar.
 *
 * Keys are read once at module load time. Missing keys are logged as errors
 * but do NOT throw — throwing here would crash the Next.js server process.
 * Instead, route handlers should call the guard helpers below, which return
 * a 500 Response when a key is absent.
 *
 * Requirements: 1.5, 1.6, 14.5
 */

// Read keys from process.env (server-side only; never included in client bundles)
export const ANAKIN_API_KEY: string | undefined = process.env.ANAKIN_API_KEY;
export const GEMINI_API_KEY: string | undefined = process.env.GEMINI_API_KEY;

// Log descriptive errors for any missing keys at startup so they appear in
// server logs immediately, without crashing the process (Requirement 1.6).
if (!ANAKIN_API_KEY) {
  console.error(
    '[roi-radar] Missing required environment variable: ANAKIN_API_KEY. ' +
      'The /api/radar route will return 500 until this key is set.'
  );
}

if (!GEMINI_API_KEY) {
  console.error(
    '[roi-radar] Missing required environment variable: GEMINI_API_KEY. ' +
      'The /api/verdict route will return 500 until this key is set.'
  );
}

/**
 * Returns the ANAKIN_API_KEY, or a 500 Response if it is not configured.
 *
 * Usage in a route handler:
 *   const keyOrResponse = requireAnakinApiKey();
 *   if (keyOrResponse instanceof Response) return keyOrResponse;
 *   const key: string = keyOrResponse;
 */
export function requireAnakinApiKey(): string | Response {
  if (!ANAKIN_API_KEY) {
    return Response.json(
      { error: 'ANAKIN_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }
  return ANAKIN_API_KEY;
}

/**
 * Returns the GEMINI_API_KEY, or a 500 Response if it is not configured.
 *
 * Usage in a route handler:
 *   const keyOrResponse = requireGeminiApiKey();
 *   if (keyOrResponse instanceof Response) return keyOrResponse;
 *   const key: string = keyOrResponse;
 */
export function requireGeminiApiKey(): string | Response {
  if (!GEMINI_API_KEY) {
    return Response.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }
  return GEMINI_API_KEY;
}
