'use client';

import { useState, useEffect } from 'react';

interface ScanningLoaderProps {
  jobId: string | null;
  pollCount: number;
}

const STATUS_LINES = [
  '> INITIALIZING ROI RADAR...',
  '> CONNECTING TO ANAKIN LUMA WIRE [bangalore]',
  '> useBrowser: true | country: IN',
  null, // dynamic: jobId line
  null, // dynamic: pollCount line
  '> EXTRACTING EVENT INTELLIGENCE...',
  '> COMPUTING TRAFFIC COEFFICIENTS...',
  '> GENERATING TACTICAL VERDICTS...',
];

export default function ScanningLoader({ jobId, pollCount }: ScanningLoaderProps) {
  const [revealedCount, setRevealedCount] = useState(0);

  useEffect(() => {
    if (revealedCount >= STATUS_LINES.length) return;

    const timer = setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= STATUS_LINES.length) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 200);

    return () => clearInterval(timer);
  }, [revealedCount]);

  const progressWidth = `${Math.min(pollCount / 36, 1) * 100}%`;

  const getLine = (index: number): string => {
    if (index === 3) return `> JOB_ID: ${jobId || 'pending...'}`;
    if (index === 4) return `> POLLING... [attempt ${pollCount}/36]`;
    return STATUS_LINES[index] as string;
  };

  return (
    <>
      <style>{`
        @keyframes pulse-accent {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes blink-cursor {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .scanning-heading {
          animation: pulse-accent 1s ease-in-out infinite;
          color: #8B5CF6;
        }
        .cursor-blink {
          animation: blink-cursor 1s step-end infinite;
        }
      `}</style>

      <section
        style={{ minHeight: '50vh' }}
        className="flex flex-col justify-center px-6 py-12 w-full"
      >
        <div className="max-w-2xl mx-auto w-full">
          {/* Heading with pulse animation */}
          <h1 className="scanning-heading text-2xl font-bold tracking-widest mb-8 uppercase">
            SCANNING BANGALORE
          </h1>

          {/* Terminal lines */}
          <div className="mb-8 space-y-1">
            {Array.from({ length: revealedCount }).map((_, i) => (
              <div
                key={i}
                className="text-sm font-mono"
                style={{ color: i < revealedCount - 1 ? '#6B7280' : '#FFFFFF' }}
              >
                {getLine(i)}
                {i === revealedCount - 1 && (
                  <span className="cursor-blink ml-0.5">█</span>
                )}
              </div>
            ))}
          </div>

          {/* Job ID and poll count display */}
          {revealedCount > 0 && (
            <div className="mb-6 text-xs font-mono" style={{ color: '#6B7280' }}>
              <span>JOB: {jobId || 'pending...'}</span>
              <span className="mx-4">|</span>
              <span>POLL: {pollCount}/36</span>
            </div>
          )}

          {/* Progress bar */}
          <div
            className="w-full rounded-full overflow-hidden"
            style={{ height: '2px', backgroundColor: '#1F1F1F' }}
          >
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: progressWidth,
                backgroundColor: '#8B5CF6',
              }}
            />
          </div>

          {/* Progress percentage */}
          <div className="mt-2 text-xs font-mono text-right" style={{ color: '#6B7280' }}>
            {Math.round(Math.min(pollCount / 36, 1) * 100)}%
          </div>
        </div>
      </section>
    </>
  );
}
