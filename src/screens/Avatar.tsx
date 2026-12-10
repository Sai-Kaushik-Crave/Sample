import type { CSSProperties } from 'react';

// Jewel tones: each seat gets one, so a player keeps their colour all game.
const JEWELS = ['#d4af6a', '#5b8def', '#3fbf8f', '#d9546a', '#a77bdb', '#4cc3c9', '#e0a15b', '#e08bb0'];

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]].map((w) => [...w][0]) : [...words[0] ?? '?'].slice(0, 1);
  return letters.join('').toUpperCase();
}

interface AvatarProps {
  name: string;
  /** Seat index: decides the colour. */
  index: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  faded?: boolean;
}

/** A serif monogram in a jewel-toned ring. */
export function Avatar({ name, index, size = 'md', faded = false }: AvatarProps) {
  return (
    <span
      className={`monogram ${size}${faded ? ' faded' : ''}`}
      style={{ '--ring': JEWELS[index % JEWELS.length] } as CSSProperties}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
