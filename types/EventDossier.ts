export interface EventDossier {
  // Scraped fields
  event_name: string;
  host_name: string;
  event_url: string;
  host_bio: string;
  location_neighborhood: string;
  attendee_count: number;
  speaker_bios: string[];
  prize_pool: number;
  duration_hours: number;
  event_type: string;
  event_date: string;

  // Derived counts
  vc_count: number;
  founder_count: number;

  // Scores
  networkingScore: number;
  moneyScore: number;
  trafficFactor: number;
  roiScore: number;
  isNoise: boolean;

  // Verdict
  llm_verdict: string;

  // UI state (client-only)
  attended?: boolean;
}
