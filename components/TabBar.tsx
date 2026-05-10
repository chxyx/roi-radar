'use client';

type Tab = 'radar' | 'noise';

interface TabBarProps {
  activeTab: Tab;
  onSelect: (tab: Tab) => void;
  noiseCount?: number;
}

const TABS: { label: (noiseCount?: number) => string; value: Tab }[] = [
  { label: () => 'RADAR', value: 'radar' },
  {
    label: (noiseCount?: number) =>
      `[NOISE] (${noiseCount ?? 0} events wasting your time)`,
    value: 'noise',
  },
];

export default function TabBar({ activeTab, onSelect, noiseCount }: TabBarProps) {
  return (
    <div
      role="tablist"
      aria-label="Event feed tabs"
      style={{
        display: 'flex',
        borderBottom: '1px solid #1F1F1F',
        gap: '0',
      }}
    >
      {TABS.map(({ label, value }) => {
        const isActive = activeTab === value;
        return (
          <button
            key={value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onSelect(value)}
            style={{
              fontFamily: 'inherit',
              fontSize: '0.75rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              padding: '10px 16px',
              background: 'transparent',
              border: 'none',
              borderBottom: isActive ? '2px solid #8B5CF6' : '2px solid transparent',
              color: isActive ? '#8B5CF6' : '#6B7280',
              cursor: 'pointer',
              transition:
                'color 150ms ease-in-out, border-color 150ms ease-in-out',
              outline: 'none',
              marginBottom: '-1px',
            }}
            onMouseEnter={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.color = '#9CA3AF';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.color = '#6B7280';
              }
            }}
            onFocus={(e) => {
              (e.currentTarget as HTMLButtonElement).style.outline = `1px solid ${isActive ? '#8B5CF6' : '#3D3D3D'}`;
              (e.currentTarget as HTMLButtonElement).style.outlineOffset = '2px';
            }}
            onBlur={(e) => {
              (e.currentTarget as HTMLButtonElement).style.outline = 'none';
            }}
          >
            {label(noiseCount)}
          </button>
        );
      })}
    </div>
  );
}
