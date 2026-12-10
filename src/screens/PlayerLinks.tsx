import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Theme } from '../theme';

interface Point {
  x: number;
  y: number;
}

/** Straight lines between the players' monograms, or sagging threads between the tops of their cards. */
export type LinkKind = 'string';

/**
 * Case File joins players on the vote with red string between pinned photos.
 */
export const LINKS: Partial<Record<Theme, LinkKind>> = { casefile: 'string' };

/** Where a photo's pin sits, against its top edge (see .vote-card .monogram::after in casefile.css). */
const PIN_DROP = -2;
/** How much the string sags, for its length. */
const SAG = 0.12;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Joins each point to the nearest one placed before it, so all of them form one figure. */
function link(points: Point[]): [number, number][] {
  return points.slice(1).map((point, k) => {
    let nearest = 0;
    for (let j = 1; j <= k; j++) if (distance(points[j], point) < distance(points[nearest], point)) nearest = j;
    return [nearest, k + 1];
  });
}

/** Where an element's centre sits inside `container`, ignoring transforms (cards still dealing in). */
function centre(el: HTMLElement, container: HTMLElement): Point {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let node: HTMLElement | null = el; node && node !== container; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

function path(a: Point, b: Point): string {
  const sag = distance(a, b) * SAG;
  return `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + sag} ${b.x} ${b.y}`;
}

/**
 * The lines joining the players on a vote, drawn in the .vote-grid this sits in: between their
 * pins at the top of their photos, tucked behind the photos. `lit` says which cards are
 * selected, in the grid's order; lines touching them light up.
 */
export function PlayerLinks({ kind, lit }: { kind: LinkKind; lit: boolean[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const count = lit.length;

  useLayoutEffect(() => {
    const grid = ref.current?.parentElement;
    if (!grid) return;
    const measure = () =>
      setPoints(
        [...grid.querySelectorAll<HTMLElement>(':scope > .vote-card')].map((card) => {
          const { x, y } = centre(card, grid);
          return { x, y: y - card.offsetHeight / 2 + PIN_DROP };
        }),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [count, kind]);

  return (
    <svg ref={ref} className={`player-links ${kind}`} aria-hidden="true">
      {link(points).map(([a, b], n) => (
        <path
          key={`${a}-${b}`}
          className={lit[a] || lit[b] ? 'lit' : undefined}
          d={path(points[a], points[b])}
          pathLength={1}
          style={{ '--n': n } as CSSProperties}
        />
      ))}
    </svg>
  );
}
