/**
 * Pure scoring functions for ROI Radar.
 * No side effects — all inputs are numbers, all outputs are numbers or strings.
 */

/**
 * Computes the networking score for an event.
 * Returns 0 when attendees === 0 to avoid division by zero.
 * Formula: (vc * 5 + founders * 3) / attendees
 */
export function computeNetworkingScore(
  vc: number,
  founders: number,
  attendees: number
): number {
  if (attendees === 0) return 0;
  return (vc * 5 + founders * 3) / attendees;
}

/**
 * Computes the money score for an event.
 * Returns 0 when durationHours === 0 (does NOT substitute the default of 1).
 * Formula: prizePool / (durationHours * 4)
 */
export function computeMoneyScore(
  prizePool: number,
  durationHours: number
): number {
  if (durationHours === 0) return 0;
  return prizePool / (durationHours * 4);
}

/**
 * Computes the composite ROI score for an event.
 * Formula: (networkingScore * 10 + moneyScore * 0.001) / trafficFactor
 */
export function computeRoiScore(
  networkingScore: number,
  moneyScore: number,
  trafficFactor: number
): number {
  return (networkingScore * 10 + moneyScore * 0.001) / trafficFactor;
}

/**
 * Determines whether an event is "noise" (low-value).
 * Returns true iff ALL three conditions hold simultaneously:
 *   roiScore < 2.0 AND networkingScore < 0.5 AND moneyScore < 500
 */
export function computeIsNoise(
  roiScore: number,
  networkingScore: number,
  moneyScore: number
): boolean {
  return roiScore < 2.0 && networkingScore < 0.5 && moneyScore < 500;
}

/**
 * Derives the "Circle-Jerk Risk" label from a networking score.
 *   >= 1.5 → 'HIGH'
 *   >= 0.75 → 'MED'
 *   otherwise → 'LOW'
 */
export function getNetworkingLabel(score: number): 'HIGH' | 'MED' | 'LOW' {
  if (score >= 1.5) return 'HIGH';
  if (score >= 0.75) return 'MED';
  return 'LOW';
}

/**
 * Derives the "Vibe-to-Traffic Ratio" label from an ROI score.
 *   >= 5 → 'OPTIMAL'
 *   >= 2 → 'ACCEPTABLE'
 *   otherwise → 'SUBOPTIMAL'
 */
export function getRoiLabel(score: number): 'OPTIMAL' | 'ACCEPTABLE' | 'SUBOPTIMAL' {
  if (score >= 5) return 'OPTIMAL';
  if (score >= 2) return 'ACCEPTABLE';
  return 'SUBOPTIMAL';
}
