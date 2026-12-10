import type { CSSProperties } from 'react';
import { validateRoles, type RoleCounts } from '../game/setup';
import type { Role } from '../game/types';
import { categories } from '../game/words';
import { haptics } from '../haptics';
import { Icon, ROLE_ICONS } from './Icon';
import { Layout } from './Layout';

const CLUE_TIMER_OPTIONS = [0, 20, 30, 45].map((value) => ({ value, label: value ? `${value}s` : 'Off' }));
const DISCUSSION_TIMER_OPTIONS = [0, 60, 120, 180].map((value) => ({ value, label: value ? `${value / 60} min` : 'Off' }));

/** Open: the group decides out loud and one person taps the name. Secret: the phone goes round for private votes. */
export type VoteMode = 'open' | 'secret';
const VOTE_MODES: { value: VoteMode; label: string; note: string }[] = [
  { value: 'open', label: 'Open', note: 'Decide out loud, then tap the name.' },
  { value: 'secret', label: 'Secret', note: 'The phone goes round; each player votes in private.' },
];

interface SetupProps {
  playerCount: number;
  roleCounts: RoleCounts;
  categoryIds: string[];
  clueSeconds: number;
  discussionSeconds: number;
  voteMode: VoteMode;
  onRoleCounts: (counts: RoleCounts) => void;
  onCategories: (ids: string[]) => void;
  onClueSeconds: (seconds: number) => void;
  onDiscussionSeconds: (seconds: number) => void;
  onVoteMode: (mode: VoteMode) => void;
  onBack: () => void;
  onStart: (counts: RoleCounts) => void;
}

export function Setup({
  playerCount,
  roleCounts,
  categoryIds,
  clueSeconds,
  discussionSeconds,
  voteMode,
  onRoleCounts,
  onCategories,
  onClueSeconds,
  onDiscussionSeconds,
  onVoteMode,
  onBack,
  onStart,
}: SetupProps) {
  const problem = validateRoles(playerCount, roleCounts);
  const civilians = Math.max(playerCount - roleCounts.undercover - roleCounts.mrWhite, 0);
  const pairCount = categories.filter((c) => categoryIds.includes(c.id)).reduce((sum, c) => sum + c.pairs.length, 0);
  const allSelected = categoryIds.length === categories.length;
  // An added role cannot put impostors at or above half the table.
  const canAdd = (roleCounts.undercover + roleCounts.mrWhite + 1) * 2 < playerCount;

  function toggleCategory(id: string) {
    haptics.tap();
    onCategories(categoryIds.includes(id) ? categoryIds.filter((c) => c !== id) : [...categoryIds, id]);
  }

  return (
    <Layout
      eyebrow="Step 2 of 2"
      title="Game setup"
      subtitle={`${playerCount} players at the table.`}
      onBack={onBack}
      footer={
        <>
          {problem && <p className="error center">{problem}</p>}
          {!problem && categoryIds.length === 0 && <p className="error center">Choose at least one category.</p>}
          <button
            className="button primary"
            disabled={problem !== null || categoryIds.length === 0}
            onClick={() => onStart(roleCounts)}
          >
            <Icon name="cards" size={18} />
            Deal the cards
          </button>
        </>
      }
    >
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Roles</h2>
          <span className="panel-note">Choose your counts</span>
        </div>
        <div className="role-tiles">
          <RoleTile role="civilian" label="Civilians" count={civilians} />
          <RoleTile
            role="undercover"
            label="Undercover"
            count={roleCounts.undercover}
            canIncrease={canAdd}
            onChange={(undercover) => onRoleCounts({ ...roleCounts, undercover })}
          />
          <RoleTile
            role="mrwhite"
            label="Mr. White"
            count={roleCounts.mrWhite}
            canIncrease={canAdd}
            onChange={(mrWhite) => onRoleCounts({ ...roleCounts, mrWhite })}
          />
        </div>
        <div className="balance-bar" aria-hidden="true">
          <span className="civilian" style={{ flexGrow: civilians }} />
          <span className="undercover" style={{ flexGrow: roleCounts.undercover }} />
          <span className="mrwhite" style={{ flexGrow: roleCounts.mrWhite }} />
        </div>
        <p className="panel-note">Undercover can be 0. Choose at least one Undercover or Mr. White.</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Timers</h2>
        </div>
        <div className="field">
          <div className="field-head">
            <span className="field-label">Clues</span>
            <span className="panel-note">Per player</span>
          </div>
          <Segmented label="Clue timer" options={CLUE_TIMER_OPTIONS} value={clueSeconds} onChange={onClueSeconds} />
        </div>
        <div className="field">
          <div className="field-head">
            <span className="field-label">Discussion</span>
            <span className="panel-note">Before each vote</span>
          </div>
          <Segmented
            label="Discussion timer"
            options={DISCUSSION_TIMER_OPTIONS}
            value={discussionSeconds}
            onChange={onDiscussionSeconds}
          />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Voting</h2>
        </div>
        <Segmented label="Voting" options={VOTE_MODES} value={voteMode} onChange={onVoteMode} />
        <p className="panel-note">{VOTE_MODES.find((v) => v.value === voteMode)?.note}</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Word categories</h2>
          <button className="text-button" onClick={() => onCategories(allSelected ? [] : categories.map((c) => c.id))}>
            {allSelected ? 'Clear all' : 'Select all'}
          </button>
        </div>
        <p className="panel-note">
          {categoryIds.length} of {categories.length} categories · {pairCount} word pairs
        </p>
        <div className="category-list">
          {categories.map((category) => {
            const selected = categoryIds.includes(category.id);
            return (
              <button
                key={category.id}
                className={selected ? 'category-option selected' : 'category-option'}
                aria-pressed={selected}
                onClick={() => toggleCategory(category.id)}
              >
                <span className="category-text">
                  <span className="category-name">{category.name}</span>
                  <span className="category-count">{category.pairs.length} pairs</span>
                </span>
                <span className="category-check">{selected && <Icon name="check" size={13} />}</span>
              </button>
            );
          })}
        </div>
      </section>
    </Layout>
  );
}

interface SegmentedProps<T> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of options with a gold indicator that glides to the chosen one. */
function Segmented<T extends string | number>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div
      className="segmented"
      role="radiogroup"
      aria-label={label}
      style={{ '--i': options.findIndex((o) => o.value === value), '--n': options.length } as CSSProperties}
    >
      {options.map((option) => (
        <button
          key={option.value}
          role="radio"
          aria-checked={option.value === value}
          className={option.value === value ? 'segment selected' : 'segment'}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface RoleTileProps {
  role: Role;
  label: string;
  count: number;
  canIncrease?: boolean;
  /** Omitted for Civilians, whose count is whoever is left. */
  onChange?: (count: number) => void;
}

function RoleTile({ role, label, count, canIncrease = true, onChange }: RoleTileProps) {
  return (
    <div className={`role-tile ${role}`}>
      <Icon name={ROLE_ICONS[role]} size={24} className="role-tile-icon" />
      {/* Keyed so the number rolls in each time it changes. */}
      <span className="role-tile-count" key={count}>
        {count}
      </span>
      <span className="role-tile-label">{label}</span>
      {onChange ? (
        <div className="mini-stepper">
          <button aria-label={`Fewer ${label}`} disabled={count <= 0} onClick={() => onChange(count - 1)}>
            <Icon name="minus" size={14} />
          </button>
          <button aria-label={`More ${label}`} disabled={!canIncrease} onClick={() => onChange(count + 1)}>
            <Icon name="plus" size={14} />
          </button>
        </div>
      ) : (
        <span className="role-tile-auto">Auto</span>
      )}
    </div>
  );
}
