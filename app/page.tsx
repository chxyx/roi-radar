'use client';

import { useCallback, useEffect, useReducer } from 'react';
import type { EventDossier } from '@/types/EventDossier';
import { appReducer, initialState } from '@/app/reducer';
import ScanningLoader from '@/components/ScanningLoader';
import PriorityToggle from '@/components/PriorityToggle';
import TabBar from '@/components/TabBar';
import EventFeed from '@/components/EventFeed';

const UI_POLL_INTERVAL_MS = 3_000;

export default function Home() {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const runScan = useCallback(async () => {
    const localJobId = `wire_${Date.now().toString(36)}`;
    dispatch({ type: 'SCAN_START', jobId: localJobId });

    try {
      const radarResponse = await fetch('/api/radar', { method: 'GET' });
      if (!radarResponse.ok) {
        const errorBody = (await radarResponse.json().catch(() => ({}))) as { error?: string };
        throw new Error(errorBody.error ?? `Radar fetch failed (${radarResponse.status})`);
      }

      const events = (await radarResponse.json()) as EventDossier[];
      dispatch({ type: 'SCAN_COMPLETE', events });

      try {
        const verdictResponse = await fetch('/api/verdict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ events }),
        });

        if (!verdictResponse.ok) return;

        const verdictBody = (await verdictResponse.json()) as { events?: EventDossier[] };
        if (!Array.isArray(verdictBody.events)) return;
        dispatch({ type: 'SCAN_COMPLETE', events: verdictBody.events });
      } catch {
        // Leave existing events as-is when verdict endpoint fails.
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to complete scan.';
      dispatch({ type: 'SCAN_ERROR', message });
    }
  }, []);

  useEffect(() => {
    runScan();
  }, [runScan]);

  useEffect(() => {
    if (state.status !== 'scanning') return;
    const timer = setInterval(() => {
      dispatch({ type: 'POLL_TICK' });
    }, UI_POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [state.status]);

  const noiseCount = state.events.filter(event => event.isNoise).length;

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#000000',
        color: '#FFFFFF',
        fontFamily: 'inherit',
      }}
      className="w-full"
    >
      <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">
        {state.status === 'scanning' && (
          <ScanningLoader jobId={state.jobId} pollCount={state.pollCount} />
        )}

        {state.status === 'error' && (
          <section
            style={{
              border: '1px solid #1F1F1F',
              background: '#0A0A0A',
              padding: '20px',
            }}
          >
            <h2 className="mb-3 text-sm uppercase tracking-wider text-violet-400">Scan Failed</h2>
            <p className="mb-4 text-sm text-zinc-400">{state.errorMessage ?? 'Unknown error occurred.'}</p>
            <button
              type="button"
              onClick={runScan}
              className="px-4 py-2 text-xs uppercase tracking-wider transition-colors duration-150"
              style={{
                border: '1px solid #8B5CF6',
                color: '#8B5CF6',
                background: 'transparent',
              }}
            >
              Retry Scan
            </button>
          </section>
        )}

        {state.status === 'complete' && (
          <section className="space-y-5">
            <header className="space-y-3">
              <h1 className="text-lg uppercase tracking-[0.2em] text-violet-400">ROI Radar</h1>
              <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                Bangalore event intelligence // sorted by tactical priority
              </p>
            </header>

            <PriorityToggle
              priority={state.priority}
              onSelect={(priority) => dispatch({ type: 'SET_PRIORITY', priority })}
            />

            <TabBar
              activeTab={state.activeTab}
              noiseCount={noiseCount}
              onSelect={(tab) => dispatch({ type: 'SET_TAB', tab })}
            />

            <EventFeed
              events={state.events}
              activeTab={state.activeTab}
              onToggleAttended={(eventUrl) => dispatch({ type: 'TOGGLE_ATTENDED', eventUrl })}
            />
          </section>
        )}
      </div>
    </main>
  );
}
