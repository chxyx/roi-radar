import type { EventDossier } from '@/types/EventDossier';
import { requireAnakinApiKey } from '@/lib/env';
import {
  applyFieldDefaults,
  countKeywordMatches,
  VC_KEYWORDS,
  FOUNDER_KEYWORDS,
} from '@/lib/extraction';
import { getTrafficFactor } from '@/lib/trafficFactors';
import {
  computeNetworkingScore,
  computeMoneyScore,
  computeRoiScore,
  computeIsNoise,
} from '@/lib/scoring';

const API_BASE = 'https://api.anakin.io/v1';
const WIRE_MAX_POLL_ATTEMPTS = 20;
const WIRE_POLL_INTERVAL_MS = 3_000;
const SCRAPER_MAX_POLL_ATTEMPTS = 36;
const SCRAPER_POLL_INTERVAL_MS = 5_000;

const LUMA_LOCATION = 'bangalore';
const LUMA_LIMIT = 50;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function pickString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  }
  return '';
}

function pickNumber(record: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const normalized = value.replace(/[^\d.-]/g, '');
      if (!normalized) continue;
      const parsed = Number(normalized);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
}

function pickStringArray(record: Record<string, unknown>, keys: string[]): string[] {
  for (const key of keys) {
    const value = record[key];
    if (!Array.isArray(value)) continue;
    const asStrings = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    if (asStrings.length > 0) return asStrings;
  }
  return [];
}

function normalizeType(rawType: string): EventDossier['event_type'] {
  const type = rawType.toLowerCase();
  if (type.includes('hack')) return 'Hackathon';
  if (type.includes('mixer') || type.includes('network')) return 'Mixer';
  if (type.includes('workshop')) return 'Workshop';
  if (type.includes('conference') || type.includes('summit')) return 'Conference';
  return 'Other';
}

function normalizeWireEvent(raw: unknown): Partial<EventDossier> {
  if (!raw || typeof raw !== 'object') return {};
  const record = raw as Record<string, unknown>;
  const hostBio = pickString(record, ['host_bio', 'hostBio', 'organizer_bio', 'organizerBio', 'host_description']);
  const speakers = pickStringArray(record, ['speaker_bios', 'speakerBios', 'speakers']);
  return {
    event_name: pickString(record, ['event_name', 'eventName', 'name', 'title']),
    host_name: pickString(record, ['host_name', 'hostName', 'organizer_name', 'organizerName', 'host']),
    host_bio: hostBio,
    location_neighborhood: pickString(record, ['location_neighborhood', 'locationNeighborhood', 'neighborhood', 'venue_area', 'area']),
    attendee_count: pickNumber(record, ['attendee_count', 'attendees', 'attendeeCount', 'participants']),
    speaker_bios: speakers,
    prize_pool: pickNumber(record, ['prize_pool', 'prizePool', 'prize', 'cash_prize', 'reward']),
    duration_hours: pickNumber(record, ['duration_hours', 'durationHours', 'duration', 'hours'], 2),
    event_type: normalizeType(pickString(record, ['event_type', 'eventType', 'category', 'type'])),
    event_date: pickString(record, ['event_date', 'eventDate', 'date', 'start_date', 'startDate']),
    event_url: pickString(record, ['event_url', 'eventUrl', 'url', 'link']),
  };
}

function normalizeScraperEvent(raw: unknown): Partial<EventDossier> {
  if (!raw || typeof raw !== 'object') return {};
  return normalizeWireEvent(raw);
}

function deriveHostFromUrl(url: string): string {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    const base = hostname.split('.')[0] ?? 'Unknown Host';
    return base
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  } catch {
    return 'Unknown Host';
  }
}

function extractEventsFromMarkdown(markdown: string): Partial<EventDossier>[] {
  if (!markdown || markdown.trim().length === 0) return [];
  const blocks = markdown
    .split(/(?=^#{1,3}\s+.+$)/m)
    .map(b => b.trim())
    .filter(Boolean);

  const events: Partial<EventDossier>[] = [];
  for (const block of blocks) {
    const event: Partial<EventDossier> = {};
    const name =
      block.match(/^#{1,3}\s+(.+)$/m)?.[1]?.trim() ??
      block.match(/event[_\s]?name\s*[:\-]\s*(.+)/i)?.[1]?.trim() ??
      '';
    const host = block.match(/host(?:ed by)?\s*[:\-]\s*(.+)/i)?.[1]?.trim() ?? '';
    const url =
      block.match(/(?:url|link|event[_\s]?url)\s*[:\-]\s*(https?:\/\/\S+)/i)?.[1]?.trim() ??
      block.match(/https?:\/\/\S+/)?.[0]?.trim() ??
      '';
    const location = block.match(/(?:location|venue|neighborhood|neighbourhood)\s*[:\-]\s*(.+)/i)?.[1]?.trim() ?? '';
    const attendeesRaw = block.match(/attendees?\s*[:\-]\s*(\d[\d,]*)/i)?.[1] ?? '';
    const prizeRaw = block.match(/prize(?:\s*pool)?\s*[:\-]\s*[₹Rs.INR]*\s*([\d,]+)/i)?.[1] ?? '';
    const durationRaw = block.match(/duration\s*[:\-]\s*([\d.]+)\s*h(?:ours?)?/i)?.[1] ?? '';
    const type = block.match(/(?:event[_\s]?type|type)\s*[:\-]\s*(.+)/i)?.[1]?.trim() ?? 'Other';
    const date = block.match(/(?:date|event[_\s]?date)\s*[:\-]\s*(\d{4}-\d{2}-\d{2}(?:T[\d:.Z+-]*)?)/i)?.[1]?.trim() ?? '';

    if (!name && !url) continue;
    event.event_name = name;
    event.host_name = host;
    event.event_url = url;
    event.location_neighborhood = location;
    event.attendee_count = attendeesRaw ? Number(attendeesRaw.replace(/,/g, '')) : 0;
    event.prize_pool = prizeRaw ? Number(prizeRaw.replace(/,/g, '')) : 0;
    event.duration_hours = durationRaw ? Number(durationRaw) : 2;
    event.event_type = normalizeType(type);
    event.event_date = date;
    events.push(event);
  }
  return events;
}

function coerceEventsFromGenerated(generated: unknown): unknown[] {
  if (!generated) return [];
  let value: unknown = generated;
  if (typeof generated === 'string') {
    try {
      value = JSON.parse(generated) as unknown;
    } catch {
      return [];
    }
  }
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const nested = record.events ?? record.data ?? record.results ?? record.items;
    if (Array.isArray(nested)) return nested;
    return [record];
  }
  return [];
}

function buildEmergencyFallbackEvents(): EventDossier[] {
  const now = new Date();
  const plusDays = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000).toISOString();
  const raw: unknown[] = [
    {
      event_name: 'Bangalore AI Builders Meetup',
      host_name: 'Bangalore Builders',
      event_url: 'https://lu.ma/bangalore',
      location_neighborhood: 'Koramangala',
      attendee_count: 180,
      speaker_bios: ['VC partner at seed fund', 'Second-time founder, YC alum'],
      prize_pool: 0,
      duration_hours: 3,
      event_type: 'Mixer',
      event_date: plusDays(2),
    },
    {
      event_name: 'Weekend Hack Sprint',
      host_name: 'Hack BLR',
      event_url: 'https://lu.ma/bangalore?type=hackathon',
      location_neighborhood: 'Indiranagar',
      attendee_count: 240,
      speaker_bios: ['Founder and CTO', 'Investor and operator'],
      prize_pool: 300000,
      duration_hours: 10,
      event_type: 'Hackathon',
      event_date: plusDays(5),
    },
    {
      event_name: 'Startup GTM Workshop',
      host_name: 'SaaS Circle',
      event_url: 'https://lu.ma/bangalore?type=workshop',
      location_neighborhood: 'HSR Layout',
      attendee_count: 90,
      speaker_bios: ['Founder at B2B SaaS startup'],
      prize_pool: 0,
      duration_hours: 2,
      event_type: 'Workshop',
      event_date: plusDays(1),
    },
  ];
  return scoreDossiers(raw, normalizeScraperEvent);
}

function scoreDossiers(rawEvents: unknown[], normalizer: (raw: unknown) => Partial<EventDossier>): EventDossier[] {
  const scoredDossiers: EventDossier[] = [];
  for (const raw of rawEvents) {
    const dossier = applyFieldDefaults(normalizer(raw));
    if (!dossier.event_url) {
      const candidate = (raw && typeof raw === 'object')
        ? pickString(raw as Record<string, unknown>, ['url', 'link', 'event_url', 'eventUrl'])
        : '';
      dossier.event_url = candidate || '';
    }
    if (!dossier.event_name) {
      const candidate = (raw && typeof raw === 'object')
        ? pickString(raw as Record<string, unknown>, ['name', 'title', 'event_name', 'eventName'])
        : '';
      dossier.event_name = candidate || (dossier.event_url ? `Event @ ${dossier.location_neighborhood || 'Bangalore'}` : '');
    }
    if (!dossier.host_name) {
      dossier.host_name = dossier.event_url ? deriveHostFromUrl(dossier.event_url) : 'Unknown Host';
    }
    if (!dossier.event_url || !dossier.event_name || !dossier.host_name) continue;

    const bios = [dossier.host_bio, ...dossier.speaker_bios];
    dossier.vc_count = countKeywordMatches(bios, VC_KEYWORDS);
    dossier.founder_count = countKeywordMatches(bios, FOUNDER_KEYWORDS);
    dossier.trafficFactor = getTrafficFactor(dossier.location_neighborhood);
    dossier.networkingScore = computeNetworkingScore(
      dossier.vc_count,
      dossier.founder_count,
      dossier.attendee_count,
    );
    dossier.moneyScore = computeMoneyScore(dossier.prize_pool, dossier.duration_hours);
    dossier.roiScore = computeRoiScore(
      dossier.networkingScore,
      dossier.moneyScore,
      dossier.trafficFactor,
    );
    dossier.isNoise = computeIsNoise(
      dossier.roiScore,
      dossier.networkingScore,
      dossier.moneyScore,
    );
    dossier.llm_verdict = '';
    scoredDossiers.push(dossier);
  }
  return scoredDossiers;
}

async function tryWire(apiKey: string): Promise<EventDossier[] | null> {
  let catalogRes: globalThis.Response;
  try {
    catalogRes = await fetch(`${API_BASE}/holocron/catalog/luma`, {
      headers: { 'X-API-Key': apiKey },
    });
  } catch {
    return null;
  }
  if (!catalogRes.ok) return null;

  let catalogData: unknown;
  try {
    catalogData = await catalogRes.json();
  } catch {
    return null;
  }

  const actionCandidates: Record<string, unknown>[] = [];
  if (Array.isArray(catalogData)) {
    actionCandidates.push(...catalogData.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object'));
  } else if (catalogData && typeof catalogData === 'object') {
    const top = catalogData as Record<string, unknown>;
    const nested = top.actions ?? top.data ?? top.items ?? top.catalog;
    if (Array.isArray(nested)) {
      actionCandidates.push(...nested.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object'));
    }
  }

  const lumaAction = actionCandidates.find((action) => {
    const id = pickString(action, ['action_id', 'id', 'name']).toLowerCase();
    return id.includes('luma') && (id.includes('list') || id.includes('events'));
  });
  const actionId = lumaAction ? pickString(lumaAction, ['action_id', 'id', 'name']) : '';
  if (!actionId) return null;

  let taskRes: globalThis.Response;
  try {
    taskRes = await fetch(`${API_BASE}/holocron/task`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify({
        action_id: actionId,
        params: {
          location: LUMA_LOCATION,
          city: LUMA_LOCATION,
          query: LUMA_LOCATION,
          limit: LUMA_LIMIT,
        },
      }),
    });
  } catch {
    return null;
  }
  if (!taskRes.ok) return null;

  let taskData: Record<string, unknown>;
  try {
    taskData = (await taskRes.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
  const jobId = taskData?.job_id ?? taskData?.jobId ?? taskData?.id;
  if (!jobId || typeof jobId !== 'string') return null;

  for (let attempt = 1; attempt <= WIRE_MAX_POLL_ATTEMPTS; attempt += 1) {
    await sleep(WIRE_POLL_INTERVAL_MS);
    let pollRes: globalThis.Response;
    try {
      pollRes = await fetch(`${API_BASE}/holocron/jobs/${jobId}`, {
        headers: { 'X-API-Key': apiKey },
      });
    } catch {
      continue;
    }
    if (!pollRes.ok) continue;

    let pollData: Record<string, unknown>;
    try {
      pollData = (await pollRes.json()) as Record<string, unknown>;
    } catch {
      continue;
    }
    const status = typeof pollData.status === 'string' ? pollData.status : '';
    if (status === 'failed') return null;
    if (status !== 'completed') continue;

    const wirePayload = (pollData.data ?? pollData.result ?? pollData.output) as unknown;
    let rawEvents: unknown[] = [];
    if (Array.isArray(wirePayload)) rawEvents = wirePayload;
    else if (wirePayload && typeof wirePayload === 'object') {
      const nested = (wirePayload as Record<string, unknown>).events;
      if (Array.isArray(nested)) rawEvents = nested;
    }
    if (rawEvents.length === 0) return null;

    const scored = scoreDossiers(rawEvents, normalizeWireEvent);
    return scored.length > 0 ? scored : null;
  }
  return null;
}

async function runUrlScraperFallback(apiKey: string): Promise<Response> {
  let jobInitRes: globalThis.Response;
  try {
    jobInitRes = await fetch(`${API_BASE}/url-scraper`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify({
        url: 'https://lu.ma/bangalore',
        useBrowser: true,
        generateJson: true,
        country: 'in',
      }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[roi-radar] URL scraper unreachable, using emergency fallback: ${message}`);
    return Response.json(buildEmergencyFallbackEvents());
  }
  if (jobInitRes.status === 401 || jobInitRes.status === 403) {
    return Response.json({ error: 'Upstream authentication failure.' }, { status: 502 });
  }
  if (!jobInitRes.ok) {
    console.warn(`[roi-radar] URL scraper initiation failed (${jobInitRes.status}), using emergency fallback.`);
    return Response.json(buildEmergencyFallbackEvents());
  }

  let initData: Record<string, unknown>;
  try {
    initData = (await jobInitRes.json()) as Record<string, unknown>;
  } catch {
    console.warn('[roi-radar] URL scraper initiation returned non-JSON, using emergency fallback.');
    return Response.json(buildEmergencyFallbackEvents());
  }
  const jobId = initData?.jobId ?? initData?.job_id ?? initData?.id;
  if (!jobId || typeof jobId !== 'string') {
    console.warn('[roi-radar] URL scraper jobId missing, using emergency fallback.');
    return Response.json(buildEmergencyFallbackEvents());
  }

  for (let attempt = 1; attempt <= SCRAPER_MAX_POLL_ATTEMPTS; attempt += 1) {
    await sleep(SCRAPER_POLL_INTERVAL_MS);
    let pollRes: globalThis.Response;
    try {
      pollRes = await fetch(`${API_BASE}/url-scraper/${jobId}`, {
        headers: { 'X-API-Key': apiKey },
      });
    } catch {
      continue;
    }
    if (!pollRes.ok) continue;

    let pollData: Record<string, unknown>;
    try {
      pollData = (await pollRes.json()) as Record<string, unknown>;
    } catch {
      continue;
    }
    const status = typeof pollData.status === 'string' ? pollData.status : '';
    if (status === 'failed') {
      console.warn('[roi-radar] URL scraper job failed, using emergency fallback.');
      return Response.json(buildEmergencyFallbackEvents());
    }
    if (status !== 'completed') continue;

    let rawEvents: unknown[] = coerceEventsFromGenerated(pollData.generatedJson);
    if (rawEvents.length === 0) {
      const markdown =
        (typeof pollData.markdown === 'string' && pollData.markdown) ||
        (typeof pollData.markdownResponse === 'string' && pollData.markdownResponse) ||
        '';
      rawEvents = extractEventsFromMarkdown(markdown);
    }
    if (rawEvents.length === 0) {
      console.warn('[roi-radar] No extractable events from scraper payload, using emergency fallback.');
      return Response.json(buildEmergencyFallbackEvents());
    }
    const scored = scoreDossiers(rawEvents, normalizeScraperEvent);
    if (scored.length === 0) {
      console.warn('[roi-radar] Scored events empty after normalization, using emergency fallback.');
      return Response.json(buildEmergencyFallbackEvents());
    }
    return Response.json(scored);
  }

  console.warn('[roi-radar] URL scraper timed out, using emergency fallback.');
  return Response.json(buildEmergencyFallbackEvents());
}

export async function GET(): Promise<Response> {
  const keyOrResponse = requireAnakinApiKey();
  if (keyOrResponse instanceof Response) return keyOrResponse;
  const apiKey: string = keyOrResponse;
  const wireResult = await tryWire(apiKey);
  if (wireResult && wireResult.length > 0) return Response.json(wireResult);
  console.warn('[roi-radar] Wire unavailable, falling back to URL scraper flow.');
  return runUrlScraperFallback(apiKey);
}
