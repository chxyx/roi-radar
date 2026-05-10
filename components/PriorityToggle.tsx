'use client';

type Priority = 'ROI' | 'NETWORKING' | 'MONEY';

interface PriorityToggleProps {
  priority: Priority | null;
  onSelect: (p: Priority) => void;
}

const BUTTONS: { label: string; value: Priority }[] = [
  { label: 'NETWORKING', value: 'NETWORKING' },
  { label: 'MONEY', value: 'MONEY' },
  { label: 'ROI:TIME', value: 'ROI' },
];

export default function PriorityToggle({ priority, onSelect }: PriorityToggleProps) {
  return (
    <div
      role="group"
      aria-label="Priority selection"
      style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
    >
      {BUTTONS.map(({ label, value }) => {
        const isActive = priority === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onSelect(value)}
            aria-pressed={isActive}
            style={{
              fontFamily: 'inherit',
              fontSize: '0.75rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              padding: '6px 14px',
              background: 'transparent',
              border: `1px solid ${isActive ? '#8B5CF6' : '#1F1F1F'}`,
              color: isActive ? '#8B5CF6' : '#6B7280',
              cursor: 'pointer',
              borderRadius: '0',
              transition: 'color 150ms ease-in-out, border-color 150ms ease-in-out',
              outline: 'none',
            }}
            onMouseEnter={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.borderColor = '#3D3D3D';
                (e.currentTarget as HTMLButtonElement).style.color = '#9CA3AF';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.borderColor = '#1F1F1F';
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
            {label}
          </button>
        );
      })}
    </div>
  );
}
