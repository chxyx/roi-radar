/**
 * Neighbourhood → traffic factor lookup table.
 * Higher values represent worse commute conditions.
 * Range: 1.1 (Jayanagar, best) to 2.8 (Whitefield, worst).
 */
export const TRAFFIC_FACTORS: Record<string, number> = {
  'Whitefield': 2.8,
  'Electronic City': 2.5,
  'Marathahalli': 2.2,
  'Koramangala': 1.3,
  'Indiranagar': 1.2,
  'HSR Layout': 1.4,
  'MG Road': 1.5,
  'Jayanagar': 1.1,
};

/**
 * Returns the traffic factor for a given neighbourhood.
 * Falls back to 1.5 for any neighbourhood not in the lookup table.
 *
 * @param neighborhood - The neighbourhood name to look up
 * @returns The traffic factor multiplier (1.1–2.8 for known, 1.5 for unknown)
 */
export function getTrafficFactor(neighborhood: string): number {
  return TRAFFIC_FACTORS[neighborhood] ?? 1.5;
}
