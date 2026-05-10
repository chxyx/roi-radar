import type { EventDossier } from '@/types/EventDossier';

export interface AppState {
  priority: 'ROI' | 'NETWORKING' | 'MONEY';
  events: EventDossier[];
  status: 'idle' | 'scanning' | 'complete' | 'error';
  jobId: string | null;
  pollCount: number;
  activeTab: 'radar' | 'noise';
  errorMessage: string | null;
}

export type Action =
  | { type: 'SCAN_START'; jobId: string }
  | { type: 'POLL_TICK' }
  | { type: 'SCAN_COMPLETE'; events: EventDossier[] }
  | { type: 'SCAN_ERROR'; message: string }
  | { type: 'SET_PRIORITY'; priority: 'ROI' | 'NETWORKING' | 'MONEY' }
  | { type: 'SET_TAB'; tab: 'radar' | 'noise' }
  | { type: 'TOGGLE_ATTENDED'; eventUrl: string };

export const initialState: AppState = {
  priority: 'ROI',
  events: [],
  status: 'idle',
  jobId: null,
  pollCount: 0,
  activeTab: 'radar',
  errorMessage: null,
};

/**
 * Sorts events descending by the score corresponding to the given priority.
 * Tiebreaker: event_date ascending.
 */
function sortByPriority(
  events: EventDossier[],
  priority: 'ROI' | 'NETWORKING' | 'MONEY'
): EventDossier[] {
  const scoreKey: keyof EventDossier =
    priority === 'NETWORKING'
      ? 'networkingScore'
      : priority === 'MONEY'
      ? 'moneyScore'
      : 'roiScore';

  return [...events].sort((a, b) => {
    const scoreDiff = (b[scoreKey] as number) - (a[scoreKey] as number);
    if (scoreDiff !== 0) return scoreDiff;
    // Tiebreaker: event_date ascending
    return a.event_date.localeCompare(b.event_date);
  });
}

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SCAN_START':
      return {
        ...state,
        status: 'scanning',
        jobId: action.jobId,
        pollCount: 0,
      };

    case 'POLL_TICK':
      if (state.status !== 'scanning') return state;
      return {
        ...state,
        pollCount: state.pollCount + 1,
      };

    case 'SCAN_COMPLETE':
      return {
        ...state,
        status: 'complete',
        events: sortByPriority(action.events, state.priority),
        jobId: null,
        pollCount: 0,
      };

    case 'SCAN_ERROR':
      return {
        ...state,
        status: 'error',
        errorMessage: action.message,
        // events and jobId are preserved unchanged
      };

    case 'SET_PRIORITY':
      return {
        ...state,
        priority: action.priority,
        events: sortByPriority(state.events, action.priority),
      };

    case 'SET_TAB':
      return {
        ...state,
        activeTab: action.tab,
      };

    case 'TOGGLE_ATTENDED':
      return {
        ...state,
        events: state.events.map((event) =>
          event.event_url === action.eventUrl
            ? { ...event, attended: !event.attended }
            : event
        ),
      };

    default:
      return state;
  }
}
