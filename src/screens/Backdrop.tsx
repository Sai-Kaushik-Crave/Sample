import { useState, type CSSProperties } from 'react';

/** Pencil doodles in the sketchbook's margins: [path, left %, top %, size px, rotation]. */
const DOODLES: [string, number, number, number, number][] = [
  ['M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z', 5, 9, 38, -12],
  ['M12 12a1 1 0 1 1 2 0a2.5 2.5 0 1 1-5 0a4 4 0 1 1 8 0a5.5 5.5 0 1 1-11 0a7 7 0 1 1 14 0', 80, 15, 46, 0],
  ['M8 8.5a4 4 0 1 1 6 3.4c-1.5.9-2 1.7-2 3.2M12 19.5v.6', 3, 44, 40, 10],
  ['M3 17c4-.5 6.5-4.5 9.5-7.5S19 5.5 21 6.5M17.5 3.5L21 6.5l-3.8 2.6', 84, 49, 48, -6],
  ['M8 16.5V6.5c0-.6.4-1 1-1h6c.6 0 1 .4 1 1v10M4.5 17c2 1.4 13 1.4 15 0M8 13h8', 6, 79, 44, 8],
  ['M4.5 12a7.5 5.5 0 1 1 4 4.9L4 20l1.4-3.9A6 6 0 0 1 4.5 12z', 83, 83, 42, 6],
  ['M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11', 44, 4, 22, 0],
];

/** Two continuous routes: a wide orbit and a narrower figure eight. */
const FLIGHTS = [
  { id: 'wide', duration: '19s', path: 'M35 180C90 70 300 75 355 190S340 510 300 650S75 735 40 600S5 290 35 180Z' },
  { id: 'loop', duration: '25s', path: 'M330 680C220 750 30 560 60 440S340 290 320 160S100 60 75 180S320 410 340 510S380 640 330 680Z' },
];

/** Small graphite stars taking shape in the notebook margins. */
function PencilStars() {
  return (
    <div className="pencil-stars only-sketch" aria-hidden="true">
      {['one', 'two'].map((name) => (
        <svg key={name} className={`pencil-star ${name}`} viewBox="0 0 48 56" fill="none">
          <path pathLength={1} d="M24 5L29 20L44 21L32 30L36 46L23 36L10 45L14 29L3 19L19 19Z" />
          <path className="star-shading" pathLength={1} d="M23 12L21 23L9 22M17 29L14 37M25 31L33 39M30 24L37 23" />
        </svg>
      ))}
    </div>
  );
}

/**
 * The room behind every screen. Classic: a soft overhead light, drifting gold dust and
 * film grain.
 * Sketch: sketchbook paper with living pencil doodles: margin sketches that draw and rub
 * themselves out, rising question marks, a paper airplane, and graphite stars that sketch themselves in the margins. Case File: a detective's corkboard at night under a desk lamp, the
 * light through the window blinds slowly shifting and rain running down it.
 * All are rendered; the theme on <html> shows its own (see the theme stylesheets).
 */
export function Backdrop() {
  const [dust] = useState(() =>
    Array.from({ length: 26 }, () => ({
      left: Math.random() * 100,
      top: 30 + Math.random() * 70,
      size: 1 + Math.random() * 1.8,
      delay: -Math.random() * 20,
      duration: 14 + Math.random() * 12,
    })),
  );
  const [questions] = useState(() =>
    Array.from({ length: 7 }, () => ({
      left: 4 + Math.random() * 92,
      size: 18 + Math.random() * 16,
      delay: -Math.random() * 24,
      duration: 18 + Math.random() * 12,
      sway: (Math.random() - 0.5) * 50,
    })),
  );
  // Rain on the window, its shadow running down the light the blinds let onto the corkboard.
  const [rain] = useState(() =>
    Array.from({ length: 22 }, () => ({
      left: Math.random() * 100,
      length: 7 + Math.random() * 12,
      delay: -Math.random() * 8,
      duration: 3 + Math.random() * 4,
    })),
  );

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <div className="neon-city only-neon">
          <div className="neon-haze violet" />
          <div className="neon-haze pink" />
          <div className="neon-skyline">
            {[34, 51, 28, 67, 43, 78, 56, 32, 61, 45, 70, 38].map((height, i) => (
              <span key={i} style={{ height: `${height}%`, '--building': i } as CSSProperties} />
            ))}
          </div>
          <div className="neon-blinds" />
          <div className="neon-rain" />
          <div className="neon-floor" />
        </div>
        <div className="deco-frame only-classic">
          {['tl', 'tr', 'bl', 'br'].map((corner) => (
            <svg key={corner} className={`deco-corner ${corner}`} viewBox="0 0 64 64" fill="none">
              <path d="M2 62V2H62M8 49V8H49M2 32L32 2M8 40L40 8M16 2V16H2M8 24L24 8M2 62L8 49M62 2L49 8" />
              <path d="M16 16L28 20L20 28Z" />
            </svg>
          ))}
          <span className="deco-glint" />
        </div>
        <div className="spotlight-glow only-classic" />
        <div className="side-glow only-classic" />
        {dust.map((d, i) => (
          <span
            key={i}
            className="dust only-classic"
            style={{
              left: `${d.left}%`,
              top: `${d.top}%`,
              width: d.size,
              height: d.size,
              animationDelay: `${d.delay}s`,
              animationDuration: `${d.duration}s`,
            }}
          />
        ))}

        <div className="paper only-sketch">
          <div className="notebook-spine">
            {Array.from({ length: 24 }, (_, i) => <span key={i} />)}
          </div>
          <div className="paper-light" />
          {DOODLES.map(([d, left, top, size, rotate], i) => (
            <svg
              key={i}
              className="doodle"
              viewBox="0 0 24 24"
              style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, rotate: `${rotate}deg`, animationDelay: `${i * 1.9}s` }}
            >
              <path d={d} pathLength={1} />
            </svg>
          ))}


          {/* Question marks drifting up the page, like Classic's gold dust. */}
          {questions.map((q, i) => (
            <span
              key={i}
              className="question"
              style={
                {
                  left: `${q.left}%`,
                  fontSize: q.size,
                  animationDelay: `${q.delay}s`,
                  animationDuration: `${q.duration}s`,
                  '--sway': `${q.sway}px`,
                } as CSSProperties
              }
            >
              ?
            </span>
          ))}

          {/* Each plane follows its own closed route without stopping or jumping. */}
          {FLIGHTS.map(({ id, duration, path }) => (
            <svg key={id} className={`flight flight-${id}`} viewBox="0 0 400 800" preserveAspectRatio="xMidYMid meet">
              <path className="flight-trail" d={path} />
              <g className="flight-plane">
                <path d="M-13-7L15 0-13 7-7 0Z M-7 0H15" />
                <animateMotion path={path} rotate="auto" dur={duration} repeatCount="indefinite" />
              </g>
            </svg>
          ))}
        </div>

        <div className="board only-casefile">
          <div className="evidence-edges">
            <svg className="evidence-strings" viewBox="0 0 500 800" preserveAspectRatio="none">
              <path d="M12 142L470 52L495 634L18 740L12 142M18 740L470 52" />
              <g>{[[12,142],[470,52],[495,634],[18,740]].map(([x,y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />)}</g>
            </svg>
            <div className="evidence-slip fingerprint-slip">
              <svg viewBox="0 0 90 110" fill="none">
                <path d="M14 65C0 15 82 7 78 56M20 72C6 30 66 15 71 50C75 76 58 94 49 99M26 79C11 39 61 28 64 52C67 76 49 91 42 96M32 83C20 49 52 35 57 53C61 70 43 86 36 89M39 79C29 57 43 45 49 54C55 66 40 77 39 79M13 76L18 88M72 79L63 96M28 19C47 5 70 17 79 31" />
              </svg>
              <span className="evidence-rule" />
              <span className="evidence-rule short" />
            </div>
            <div className="evidence-slip map-slip">
              <svg viewBox="0 0 100 130" fill="none">
                <path d="M-10 30L110 70M-10 75L110 112M15-10L-5 140M58-10L28 140M95-10L66 140M-10 2L110 42M-10 108L110 145" />
                <path d="M31 20L49 25L43 45L25 38ZM64 72L82 78L77 96L59 91ZM11 80L25 84L20 103L6 99" />
                <circle cx="53" cy="64" r="16" className="map-mark" />
              </svg>
            </div>
          </div>
          <div className="window-light">
            {rain.map((r, i) => (
              <span
                key={i}
                className="raindrop"
                style={{ left: `${r.left}%`, height: r.length, animationDelay: `${r.delay}s`, animationDuration: `${r.duration}s` }}
              />
            ))}
          </div>
          <div className="lamp" />
          {/* Dust turning in the lamplight, like Classic's gold dust. */}
          {dust.map((d, i) => (
            <span
              key={i}
              className="mote"
              style={{
                left: `${d.left}%`,
                top: `${d.top}%`,
                width: d.size,
                height: d.size,
                animationDelay: `${d.delay}s`,
                animationDuration: `${d.duration}s`,
              }}
            />
          ))}
        </div>

        <div className="grain" />

        {/* Sketch's "boiling" lines: three slightly different hand-drawn wobbles to flick between. */}
        <svg className="sketch-filters" width="0" height="0">
          {[1, 2, 3].map((seed) => (
            <filter key={seed} id={`boil-${seed}`} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
          {/* Case File's rubber stamps: ragged edges, and flecks where the ink didn't take. */}
          <filter id="stamp-ink" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="speckle" />
            <feColorMatrix in="speckle" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.6 0 0 0 3" result="flecks" />
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="ragged" />
            <feComposite in="ragged" in2="flecks" operator="in" />
          </filter>
        </svg>
      </div>

      <PencilStars />
    </>
  );
}
