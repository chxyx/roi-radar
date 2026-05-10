import type { EventDossier } from '@/types/EventDossier';

/**
 * Escapes special regex characters in a string so it can be used
 * safely inside a RegExp constructor.
 */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * VC-related keywords for bio matching.
 * Requirements: 4.2
 */
export const VC_KEYWORDS: string[] = [
  'VC',
  'venture',
  'investor',
  'partner at',
  'general partner',
  'fund',
];

/**
 * Founder-related keywords for bio matching.
 * Requirements: 4.3
 */
export const FOUNDER_KEYWORDS: string[] = [
  'founder',
  'co-founder',
  'CEO',
  'built',
  'started',
  'YC',
  'Y Combinator',
];

/**
 * Counts the number of bio entries that contain at least one whole-word,
 * case-insensitive match for any of the given keywords.
 * Each bio entry contributes at most 1 to the count regardless of how many
 * keywords match within it.
 *
 * Requirements: 4.2, 4.3
 */
export function countKeywordMatches(bios: string[], keywords: string[]): number {
  return bios.filter(bio =>
    keywords.some(kw =>
      new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(bio)
    )
  ).length;
}

/**
 * Splits an array into sequential chunks of the given size.
 * The final chunk may be smaller than `size` if the array length is not
 * evenly divisible.
 *
 * Requirements: 5.4
 */
export function splitIntoBatches<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [];
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

/**
 * Applies field defaults to a partial EventDossier, producing a complete
 * EventDossier with all optional fields filled in.
 *
 * Requirements: 4.1
 */
export function applyFieldDefaults(raw: Partial<EventDossier>): EventDossier {
  return {
    // Required fields — passed through as-is (caller must ensure they exist)
    event_name: raw.event_name ?? '',
    host_name: raw.host_name ?? '',
    event_url: raw.event_url ?? '',

    // Optional scraped fields with defaults
    host_bio: raw.host_bio ?? '',
    location_neighborhood: raw.location_neighborhood ?? '',
    attendee_count: raw.attendee_count ?? 0,
    speaker_bios: raw.speaker_bios ?? [],
    prize_pool: raw.prize_pool ?? 0,
    duration_hours: raw.duration_hours ?? 1,
    event_type: raw.event_type ?? 'Other',
    event_date: raw.event_date ?? '',

    // Derived counts with defaults
    vc_count: raw.vc_count ?? 0,
    founder_count: raw.founder_count ?? 0,

    // Score fields with defaults
    networkingScore: raw.networkingScore ?? 0,
    moneyScore: raw.moneyScore ?? 0,
    trafficFactor: raw.trafficFactor ?? 1.5,
    roiScore: raw.roiScore ?? 0,
    isNoise: raw.isNoise ?? false,

    // Verdict with default
    llm_verdict: raw.llm_verdict ?? '',

    // UI state
    attended: raw.attended ?? false,
  };
}
