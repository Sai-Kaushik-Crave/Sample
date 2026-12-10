import { useRef, useState } from 'react';
import { Icon, type IconName } from './Icon';
import { Layout } from './Layout';

const SLIDES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'eye',
    title: 'A secret word for everyone',
    text: 'The Civilians all share one word. The Undercover receives a similar one, and does not know they are different.',
  },
  {
    icon: 'hat',
    title: 'Mr. White receives nothing',
    text: 'No word at all. Listen closely, follow the room, and bluff with confidence.',
  },
  {
    icon: 'chat',
    title: 'One clue each',
    text: 'Around the circle, each player offers a single word about their secret. Subtle enough to protect it, clear enough to be trusted.',
  },
  {
    icon: 'vote',
    title: 'Cast the vote',
    text: 'Debate, then eliminate the player you trust least; a tie goes to a revote between the tied. Their role is revealed. If it is Mr. White, they may guess the word to steal the win.',
  },
  {
    icon: 'crown',
    title: 'Claim the victory',
    text: 'Civilians win by unmasking every impostor. The impostors win by surviving until a single Civilian remains. Every win scores points towards the night’s standings.',
  },
];

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'];

export function HowToPlay({ onBack }: { onBack: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const last = slide === SLIDES.length - 1;

  function goTo(index: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
  }

  return (
    <Layout
      eyebrow="The rules"
      title="How to play"
      onBack={onBack}
      footer={
        <button className="button primary" onClick={() => (last ? onBack() : goTo(slide + 1))}>
          {last ? 'Understood' : 'Continue'}
          <Icon name="arrow" size={16} />
        </button>
      }
    >
      <div
        className="carousel"
        ref={track}
        onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {SLIDES.map((s, i) => (
          <section key={s.title} className="slide" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
            <span className="slide-numeral">{NUMERALS[i]}</span>
            <div className="slide-icon">
              <Icon name={s.icon} size={40} />
            </div>
            <h2 className="slide-title">{s.title}</h2>
            <p className="slide-text">{s.text}</p>
          </section>
        ))}
      </div>
      <div className="carousel-dots">
        {SLIDES.map((s, i) => (
          <button
            key={s.title}
            className={i === slide ? 'dot active' : 'dot'}
            aria-label={`Go to step ${i + 1}`}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </Layout>
  );
}
