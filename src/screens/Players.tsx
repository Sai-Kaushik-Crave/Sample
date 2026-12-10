import { useEffect, useId, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../game/setup';
import {
  closestGroup,
  findGroup,
  isSeated,
  loadGroups,
  MAX_GROUP_NAME_LENGTH,
  removeGroup,
  saveGroups,
  upsertGroup,
  type SavedGroup,
} from '../groups';
import { haptics } from '../haptics';
import { withTransition } from '../transitions';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { Modal } from './Modal';

const MAX_NAME_LENGTH = 16;
const UNDO_MS = 5000;

/** A view-transition name unique to this item, so it can glide when its list changes. */
function vtName(prefix: string, name: string): string {
  return `${prefix}-${[...name.toLowerCase()].map((c) => c.codePointAt(0)!.toString(36)).join('-')}`;
}

interface Toast {
  /** Fresh for each toast, so a new one replays its entrance and restarts the timer. */
  id: number;
  text: ReactNode;
  /** Given the table as it is when Undo is tapped. */
  undo?: (names: string[]) => void;
}

interface PlayersProps {
  names: string[];
  onChange: (names: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}

export function Players({ names, onChange, onBack, onNext }: PlayersProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [groups, setGroups] = useState(loadGroups);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    saveGroups(groups);
  }, [groups]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (text: ReactNode, undo?: Toast['undo']) => setToast({ id: Date.now(), text, undo });

  /** Changes the list with its rows gliding into place. */
  const changeList = (next: string[]) => withTransition('list', () => onChange(next));

  function add(event: FormEvent) {
    event.preventDefault();
    const name = draft.trim();
    if (!name) return;
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      setError(`${name} is already at the table.`);
      return;
    }
    haptics.tap();
    changeList([...names, name]);
    setDraft('');
    setError(null);
  }

  function move(index: number, by: number) {
    const next = [...names];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    changeList(next);
  }

  function remove(index: number) {
    const name = names[index];
    changeList(names.filter((_, j) => j !== index));
    notify(
      <>
        Removed <strong>{name}</strong>
      </>,
      (current) => {
        // The name may have been re-added by hand meanwhile, or the table filled up.
        if (current.some((n) => n.toLowerCase() === name.toLowerCase()) || current.length >= MAX_PLAYERS) return;
        const next = [...current];
        next.splice(Math.min(index, current.length), 0, name);
        changeList(next);
      },
    );
  }

  function seatGroup(group: SavedGroup) {
    if (isSeated(group, names)) return;
    const previous = names;
    haptics.tap();
    changeList(group.names);
    setError(null);
    notify(
      <>
        Seated <strong>{group.name}</strong>
      </>,
      previous.length > 0 ? () => changeList(previous) : undefined,
    );
  }

  function deleteGroup(group: SavedGroup) {
    const index = groups.indexOf(group);
    withTransition('list', () => setGroups(removeGroup(groups, group.name)));
    notify(
      <>
        Deleted <strong>{group.name}</strong>
      </>,
      () =>
        withTransition('list', () =>
          setGroups((current) =>
            findGroup(current, group.name) ? current : [...current.slice(0, index), group, ...current.slice(index)],
          ),
        ),
    );
  }

  function saveGroup(name: string) {
    setSaving(false);
    withTransition('list', () => setGroups(upsertGroup(groups, { name, names })));
    haptics.tap();
    notify(
      <>
        Saved as <strong>{name}</strong>
      </>,
    );
  }

  const full = names.length >= MAX_PLAYERS;
  const needed = MIN_PLAYERS - names.length;
  const seatedGroup = groups.find((group) => isSeated(group, names));

  return (
    <Layout
      eyebrow="Step 1 of 2"
      title="The players"
      subtitle="Add everyone in seating order. The phone and the clues travel around the circle."
      onBack={onBack}
      footer={
        <>
          {toast && (
            <div className="toast" role="status" key={toast.id}>
              <span className="toast-text">{toast.text}</span>
              {toast.undo && (
                <button
                  className="text-button"
                  onClick={() => {
                    toast.undo?.(names);
                    setToast(null);
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          )}
          <button className="button primary" disabled={needed > 0} onClick={onNext}>
            {needed > 0 ? `Add ${needed} more player${needed === 1 ? '' : 's'}` : `Continue with ${names.length} players`}
            {needed <= 0 && <Icon name="arrow" size={16} />}
          </button>
        </>
      }
    >
      <form className="add-row" onSubmit={add}>
        <input
          className="text-input"
          value={draft}
          maxLength={MAX_NAME_LENGTH}
          placeholder={full ? `The table is full (${MAX_PLAYERS})` : 'Enter a name'}
          disabled={full}
          enterKeyHint="done"
          autoCapitalize="words"
          aria-label="Player name"
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
        />
        <button className="add-button" type="submit" disabled={full || !draft.trim()} aria-label="Add player">
          <Icon name="plus" size={22} />
        </button>
      </form>
      {error && <p className="error">{error}</p>}

      {groups.length > 0 && (
        <section className="groups" aria-label="Saved groups">
          <div className="list-header">
            <span>Saved groups</span>
            <span>Tap to seat</span>
          </div>
          <div className="group-strip">
            {groups.map((group) => {
              const seated = group === seatedGroup;
              return (
                <div
                  key={group.name}
                  className={seated ? 'group-chip seated' : 'group-chip'}
                  style={{ '--row-name': vtName('group', group.name) } as CSSProperties}
                >
                  <button
                    className="group-seat"
                    aria-pressed={seated}
                    aria-label={`Seat ${group.name}, ${group.names.length} players`}
                    onClick={() => seatGroup(group)}
                  >
                    {seated && <Icon name="check" size={13} />}
                    <span className="group-name">{group.name}</span>
                    <span className="group-count">{group.names.length}</span>
                  </button>
                  <button className="group-delete" aria-label={`Delete ${group.name}`} onClick={() => deleteGroup(group)}>
                    <Icon name="close" size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {names.length > 0 && (
        <div className="list-header">
          <span>Seating order</span>
          <span>
            {names.length} / {MAX_PLAYERS}
          </span>
        </div>
      )}

      <ol className="player-list">
        {names.map((name, i) => (
          <li key={name} className="player-row" style={{ '--row-name': vtName('player', name) } as CSSProperties}>
            <span className="seat">{String(i + 1).padStart(2, '0')}</span>
            <Avatar name={name} index={i} />
            <span className="player-name">{name}</span>
            <button className="icon-button" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
              <Icon name="up" size={16} />
            </button>
            <button
              className="icon-button"
              aria-label={`Move ${name} down`}
              disabled={i === names.length - 1}
              onClick={() => move(i, 1)}
            >
              <Icon name="down" size={16} />
            </button>
            <button className="icon-button danger" aria-label={`Remove ${name}`} onClick={() => remove(i)}>
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
      </ol>
      {names.length >= MIN_PLAYERS &&
        (seatedGroup ? (
          <p className="saved-line">
            <Icon name="check" size={14} />
            Saved as {seatedGroup.name}
          </p>
        ) : (
          <button className="button slim save-group" onClick={() => setSaving(true)}>
            <Icon name="users" size={16} />
            Save as a group
          </button>
        ))}
      {names.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="users" size={30} />
          </div>
          <p>The table is empty.</p>
          <p className="muted small">
            {groups.length > 0
              ? `Seat a saved group, or add at least ${MIN_PLAYERS} players.`
              : `Add at least ${MIN_PLAYERS} players to begin.`}
          </p>
        </div>
      )}

      {saving && (
        <SaveGroupDialog
          groups={groups}
          playerCount={names.length}
          // An edited table most likely updates the group it was seated from.
          initialName={closestGroup(groups, names)?.name ?? ''}
          onSave={saveGroup}
          onClose={() => setSaving(false)}
        />
      )}
    </Layout>
  );
}

interface SaveGroupDialogProps {
  groups: SavedGroup[];
  playerCount: number;
  initialName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

function SaveGroupDialog({ groups, playerCount, initialName, onSave, onClose }: SaveGroupDialogProps) {
  const titleId = useId();
  const [name, setName] = useState(initialName);
  const existing = name.trim() ? findGroup(groups, name) : undefined;

  return (
    <Modal labelledBy={titleId} onClose={onClose}>
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name.trim());
        }}
      >
        <div className="modal-icon">
          <Icon name="users" size={26} />
        </div>
        <h2 id={titleId} className="modal-title">
          Save this table
        </h2>
        <p className="modal-text">Name the group to seat these {playerCount} players again with one tap.</p>
        <input
          className="text-input"
          value={name}
          maxLength={MAX_GROUP_NAME_LENGTH}
          placeholder="e.g. College gang"
          autoFocus
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          aria-label="Group name"
          onChange={(e) => setName(e.target.value)}
        />
        {existing && <p className="modal-hint">This replaces the saved group “{existing.name}”.</p>}
        <div className="modal-actions">
          <button className="button primary" type="submit" disabled={!name.trim()}>
            {existing ? 'Replace group' : 'Save group'}
          </button>
          <button className="button ghost slim" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
