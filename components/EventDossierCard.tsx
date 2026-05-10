'use client';

import { EventDossier } from '@/types/EventDossier';
import { getNetworkingLabel, getRoiLabel } from '@/lib/scoring';

interface EventDossierCardProps {
  dossier: EventDossier;
  index: number;
  onToggleAttended: (url: string) => void;
}

/**
 * Formats a number using Indian number system (e.g. 500000 → "5,00,000").
 */
function formatIndianNumber(n: number): string {
  const str = Math.round(n).toString();
  if (str.length <= 3) return str;
  // Last 3 digits, then groups of 2
  const last3 = str.slice(-3);
  const rest = str.slice(0, -3);
  const groups = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return groups + ',' + last3;
}

/**
 * Returns 🟢 LIVE if event_date is today or in the past, otherwise the formatted date.
 */
function getLiveStatus(eventDate: string): { isLive: boolean; label: string } {
  if (!eventDate) return { isLive: false, label: 'TBD' };
  const date = new Date(eventDate);
  if (isNaN(date.getTime())) return { isLive: false, label: eventDate };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDay = new Date(date);
  eventDay.setHours(0, 0, 0, 0);
  if (eventDay <= today) {
    return { isLive: true, label: 'LIVE' };
  }
  return {
    isLive: false,
    label: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
}

export default function EventDossierCard({ dossier, index, onToggleAttended }: EventDossierCardProps) {
  const networkingLabel = getNetworkingLabel(dossier.networkingScore);
  const roiLabel = getRoiLabel(dossier.roiScore);
  const { isLive, label: liveLabel } = getLiveStatus(dossier.event_date);
  const prizeFormatted = dossier.prize_pool > 0 ? `₹${formatIndianNumber(dossier.prize_pool)}` : '—';
  const moneyFormatted = dossier.moneyScore > 0 ? `₹${formatIndianNumber(Math.round(dossier.moneyScore))}/hr` : '—';

  const animationDelay = `${index * 100}ms`;

  return (
    <article
      aria-label={dossier.event_name}
      style={{
        background: '#0A0A0A',
        border: '1px solid #1F1F1F',
        padding: '20px 24px',
        fontFamily: 'inherit',
        opacity: dossier.attended ? 0.5 : 1,
        transition: 'opacity 150ms ease-in-out',
        animation: `fadeIn 300ms ease-in-out both`,
        animationDelay,
        position: 'relative',
      }}
    >
      {/* Attended checkmark overlay */}
      {dossier.attended && (
        <span
          aria-label="Attended"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            fontSize: '1.25rem',
            color: '#8B5CF6',
            lineHeight: 1,
          }}
        >
          ✓
        </span>
      )}

      {/* Row 1: Badge · Location · Live status */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        {dossier.event_type && (
          <span
            style={{
              fontSize: '0.65rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#8B5CF6',
              border: '1px solid #8B5CF6',
              padding: '2px 8px',
            }}
          >
            {dossier.event_type}
          </span>
        )}
        {dossier.location_neighborhood && (
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
            📍 {dossier.location_neighborhood}
          </span>
        )}
        <span
          style={{
            fontSize: '0.75rem',
            color: isLive ? '#22C55E' : '#6B7280',
            marginLeft: 'auto',
          }}
        >
          {isLive ? '🟢 LIVE' : liveLabel}
        </span>
      </div>

      {/* Row 2: Event name */}
      <h2
        style={{
          fontSize: '1rem',
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: '#FFFFFF',
          margin: '0 0 4px 0',
          fontFamily: 'inherit',
        }}
      >
        {dossier.event_name}
      </h2>

      {/* Row 3: Host */}
      <p
        style={{
          fontSize: '0.75rem',
          color: '#6B7280',
          margin: '0 0 16px 0',
        }}
      >
        Host: {dossier.host_name}
        {dossier.host_bio ? ` · ${dossier.host_bio}` : ''}
      </p>

      {/* Divider */}
      <div style={{ borderTop: '1px solid #1F1F1F', marginBottom: '12px' }} />

      {/* Row 4: Attendees · VCs · Founders */}
      <div
        style={{
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap',
          fontSize: '0.75rem',
          color: '#9CA3AF',
          marginBottom: '6px',
          letterSpacing: '0.05em',
        }}
      >
        <span>
          <span style={{ color: '#6B7280' }}>ATTENDEES: </span>
          <span style={{ color: '#FFFFFF' }}>{dossier.attendee_count}</span>
        </span>
        <span>
          <span style={{ color: '#6B7280' }}>VCs: </span>
          <span style={{ color: '#FFFFFF' }}>{dossier.vc_count}</span>
        </span>
        <span>
          <span style={{ color: '#6B7280' }}>FOUNDERS: </span>
          <span style={{ color: '#FFFFFF' }}>{dossier.founder_count}</span>
        </span>
      </div>

      {/* Row 5: Prize · Duration */}
      <div
        style={{
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap',
          fontSize: '0.75rem',
          color: '#9CA3AF',
          marginBottom: '16px',
          letterSpacing: '0.05em',
        }}
      >
        <span>
          <span style={{ color: '#6B7280' }}>PRIZE: </span>
          <span style={{ color: '#FFFFFF' }}>{prizeFormatted}</span>
        </span>
        <span>
          <span style={{ color: '#6B7280' }}>DURATION: </span>
          <span style={{ color: '#FFFFFF' }}>{dossier.duration_hours}hrs</span>
        </span>
      </div>

      {/* Score section header */}
      <div
        style={{
          display: 'flex',
          gap: '0',
          fontSize: '0.6rem',
          color: '#6B7280',
          letterSpacing: '0.1em',
          marginBottom: '6px',
          alignItems: 'center',
        }}
      >
        <span style={{ flex: 1 }}>── NETWORKING ──</span>
        <span style={{ flex: 1, textAlign: 'center' }}>── MONEY ──</span>
        <span style={{ flex: 1, textAlign: 'right' }}>── ROI:TIME ──</span>
      </div>

      {/* Score values row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '8px',
          marginBottom: '16px',
        }}
      >
        {/* Networking score */}
        <div>
          <div style={{ fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
            {dossier.networkingScore.toFixed(3)}
          </div>
          <div style={{ fontSize: '0.6rem', color: '#6B7280', letterSpacing: '0.05em', marginTop: '2px' }}>
            Circle-Jerk Risk:
          </div>
          <div
            style={{
              fontSize: '0.65rem',
              color: networkingLabel === 'HIGH' ? '#EF4444' : networkingLabel === 'MED' ? '#F59E0B' : '#22C55E',
              letterSpacing: '0.08em',
              fontWeight: 600,
            }}
          >
            {networkingLabel}
          </div>
        </div>

        {/* Money score */}
        <div>
          <div style={{ fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
            {moneyFormatted}
          </div>
          <div style={{ fontSize: '0.6rem', color: '#6B7280', letterSpacing: '0.05em', marginTop: '2px' }}>
            Hourly Wage
          </div>
        </div>

        {/* ROI score */}
        <div>
          <div style={{ fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
            {dossier.roiScore.toFixed(2)}{' '}
            {dossier.attended && <span style={{ color: '#8B5CF6' }}>✓</span>}
          </div>
          <div style={{ fontSize: '0.6rem', color: '#6B7280', letterSpacing: '0.05em', marginTop: '2px' }}>
            Vibe:Traffic
          </div>
          <div
            style={{
              fontSize: '0.65rem',
              color: roiLabel === 'OPTIMAL' ? '#22C55E' : roiLabel === 'ACCEPTABLE' ? '#F59E0B' : '#EF4444',
              letterSpacing: '0.08em',
              fontWeight: 600,
            }}
          >
            {roiLabel}
          </div>
        </div>
      </div>

      {/* Traffic factor */}
      <div style={{ fontSize: '0.75rem', color: '#6B7280', marginBottom: '12px' }}>
        🚦 TRAFFIC: {dossier.trafficFactor}x
        {dossier.location_neighborhood && (
          <span style={{ color: '#4B5563' }}>
            {' '}
            ({dossier.trafficFactor <= 1.3
              ? 'manageable'
              : dossier.trafficFactor <= 1.8
              ? 'moderate'
              : dossier.trafficFactor <= 2.3
              ? 'heavy'
              : 'brutal'})
          </span>
        )}
      </div>

      {/* Verdict */}
      {dossier.llm_verdict && (
        <div
          style={{
            fontSize: '0.75rem',
            color: '#9CA3AF',
            borderLeft: '2px solid #8B5CF6',
            paddingLeft: '10px',
            marginBottom: '16px',
            fontStyle: 'italic',
          }}
        >
          ▶ VERDICT: {dossier.llm_verdict}
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <a
          href={dossier.event_url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: '0.7rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            padding: '8px 16px',
            background: 'transparent',
            border: '1px solid #1F1F1F',
            color: '#6B7280',
            cursor: 'pointer',
            textDecoration: 'none',
            display: 'inline-block',
            transition: 'color 150ms ease-in-out, border-color 150ms ease-in-out',
            fontFamily: 'inherit',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#3D3D3D';
            e.currentTarget.style.color = '#9CA3AF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#1F1F1F';
            e.currentTarget.style.color = '#6B7280';
          }}
          onFocus={(e) => {
            e.currentTarget.style.outline = '1px solid #3D3D3D';
            e.currentTarget.style.outlineOffset = '2px';
          }}
          onBlur={(e) => {
            e.currentTarget.style.outline = 'none';
          }}
        >
          [VIEW DOSSIER]
        </a>

        <button
          type="button"
          onClick={() => onToggleAttended(dossier.event_url)}
          aria-pressed={!!dossier.attended}
          style={{
            fontSize: '0.7rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            padding: '8px 16px',
            background: dossier.attended ? '#8B5CF6' : 'transparent',
            border: `1px solid ${dossier.attended ? '#8B5CF6' : '#1F1F1F'}`,
            color: dossier.attended ? '#FFFFFF' : '#6B7280',
            cursor: 'pointer',
            fontFamily: 'inherit',
            transition: 'color 150ms ease-in-out, border-color 150ms ease-in-out, background 150ms ease-in-out',
          }}
          onMouseEnter={(e) => {
            if (!dossier.attended) {
              e.currentTarget.style.borderColor = '#8B5CF6';
              e.currentTarget.style.color = '#8B5CF6';
            }
          }}
          onMouseLeave={(e) => {
            if (!dossier.attended) {
              e.currentTarget.style.borderColor = '#1F1F1F';
              e.currentTarget.style.color = '#6B7280';
            }
          }}
          onFocus={(e) => {
            e.currentTarget.style.outline = `1px solid ${dossier.attended ? '#8B5CF6' : '#3D3D3D'}`;
            e.currentTarget.style.outlineOffset = '2px';
          }}
          onBlur={(e) => {
            e.currentTarget.style.outline = 'none';
          }}
        >
          {dossier.attended ? '[✓ ATTENDED]' : '[MARK AS ATTENDED]'}
        </button>
      </div>
    </article>
  );
}
