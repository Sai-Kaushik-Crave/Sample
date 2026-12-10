import { useTheme } from '../theme';

function sparkle(x: number, y: number, s: number): string {
  const k = s * 0.22;
  return `M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`;
}

/**
 * The game's crest. Classic, Sketch and Case File: a top hat inside an engraved ring (gold in
 * Classic, inked in Sketch, a rubber stamp in Case File), its colours following the theme's
 * accent.
 */
export function Emblem({ className = '' }: { className?: string }) {
  const theme = useTheme();
  if (theme === 'neon') return (
    <svg className={`emblem neon-emblem ${className}`} viewBox="0 0 160 160" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path className="neon-ring" d="M12 70a69 69 0 0 1 136-4M148 88a69 69 0 0 1-135 10" />
        <g className="fingerprint-lines">
          <path d="M35 83C25 18 132 16 128 79M43 98C24 39 117 23 119 73C123 107 101 130 90 140" />
          <path d="M49 111C29 54 105 35 110 72C115 103 89 127 80 136M57 117C37 69 94 45 101 72C108 100 78 123 70 131" />
          <path d="M63 113C47 77 82 54 91 73C103 99 67 121 62 126M70 105C56 85 72 67 81 75C92 88 75 103 70 105" />
          <path d="M31 94L36 114M40 117L46 129M117 112L106 133M51 32C76 18 108 29 120 44" />
        </g>
      </g>
    </svg>
  );
  return (
    <>
      <svg className={`emblem ${className}`} viewBox="0 0 160 160" aria-hidden="true">
        <defs>
          <linearGradient id="emblem-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--accent-1)' }} />
            <stop offset="0.5" style={{ stopColor: 'var(--accent-2)' }} />
            <stop offset="1" style={{ stopColor: 'var(--accent-3)' }} />
          </linearGradient>
          <path id="emblem-top" d="M19 80 A61 61 0 0 1 141 80" />
          <path id="emblem-bottom" d="M13 80 A67 67 0 0 0 147 80" />
        </defs>

        <circle className="ring" cx="80" cy="80" r="77" fill="none" stroke="url(#emblem-gold)" strokeWidth="1" pathLength={1} />
        <circle className="ring" cx="80" cy="80" r="72" fill="none" stroke="url(#emblem-gold)" strokeWidth="0.5" opacity="0.5" pathLength={1} />
        <circle className="ring" cx="80" cy="80" r="55" fill="none" stroke="url(#emblem-gold)" strokeWidth="0.5" opacity="0.5" pathLength={1} />

        <g fill="url(#emblem-gold)">
          <text fontSize="7.2" letterSpacing="2.8" fontWeight="600">
            <textPath href="#emblem-top" startOffset="50%" textAnchor="middle">
              A GAME OF SECRETS
            </textPath>
          </text>
          <text fontSize="7.2" letterSpacing="2.8" fontWeight="600">
            <textPath href="#emblem-bottom" startOffset="50%" textAnchor="middle">
              &amp; DECEPTION
            </textPath>
          </text>
          <path d={sparkle(16, 80, 3)} />
          <path d={sparkle(144, 80, 3)} />
        </g>

        <g className="art-hat" stroke="url(#emblem-gold)" strokeLinejoin="round">
          <ellipse cx="80" cy="104" rx="34" ry="6.5" fill="#0d0c10" strokeWidth="1.4" pathLength={1} />
          <path d="M60 104 L61.5 56 Q62 50 67.5 50 H92.5 Q98 50 98.5 56 L100 104 Z" fill="#0d0c10" strokeWidth="1.4" pathLength={1} />
          <path d="M60.7 84 H99.3 L99.6 93 H60.4 Z" fill="url(#emblem-gold)" stroke="none" />
          <path d="M46 104 A34 6.5 0 0 0 114 104" fill="none" strokeWidth="1.4" pathLength={1} />
          <path d="M66 56 L65 80" stroke="#f6e7c1" strokeWidth="1" opacity="0.35" strokeLinecap="round" />
        </g>
        <g fill="url(#emblem-gold)">
          <path d={sparkle(80, 36, 4.2)} />
          <path d={sparkle(66, 40, 2.2)} />
          <path d={sparkle(94, 40, 2.2)} />
        </g>
      </svg>
    </>
  );
}
