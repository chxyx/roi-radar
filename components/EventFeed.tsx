'use client';

import { EventDossier } from '@/types/EventDossier';
import EventDossierCard from '@/components/EventDossierCard';

interface EventFeedProps {
  events: EventDossier[];
  activeTab: 'radar' | 'noise';
  onToggleAttended: (url: string) => void;
}

export default function EventFeed({ events, activeTab, onToggleAttended }: EventFeedProps) {
  const filtered = events.filter((e) =>
    activeTab === 'radar' ? !e.isNoise : e.isNoise
  );

  if (filtered.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '48px 24px',
          color: '#6B7280',
          fontSize: '0.75rem',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          fontFamily: 'inherit',
        }}
      >
        {activeTab === 'radar' ? '> No events found.' : '> No noise detected.'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {filtered.map((event, index) => (
        <EventDossierCard
          key={event.event_url}
          dossier={event}
          index={index}
          onToggleAttended={onToggleAttended}
        />
      ))}
    </div>
  );
}
