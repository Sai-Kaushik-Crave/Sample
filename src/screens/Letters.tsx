import { useEffect, useState, type CSSProperties } from 'react';
import type { Theme } from '../theme';

/** The themes that set the secret word letter by letter. */
export const LETTERED: ReadonlySet<Theme> = new Set(['casefile']);

/**
 * Text set letter by letter, so a theme can bring the letters in one after another, every
 * time `active` turns on: typed out in Case File (see .letters in casefile.css).
 * Words never break apart.
 */
export function Letters({ text, active }: { text: string; active: boolean }) {
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (active) setRound((r) => r + 1);
  }, [active]);

  let index = 0;
  return (
    <span key={round} className="letters">
      {text.split(' ').map((word, w) => (
        <span key={w}>
          {w > 0 && ' '}
          <span className="letters-word">
            {[...word].map((letter) => (
              <span key={index} style={{ '--i': index++ } as CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
