import type { CSSProperties } from 'react';
import type { Role } from '../game/types';
import { useTheme } from '../theme';

const COLUMNS = { civilian: '0%', mrwhite: '50%', undercover: '100%' };
const ROWS = { classic: '0%', sketch: '50%', casefile: '100%', neon: '0%' };

/** Each theme has its own three illustrated characters in the artwork atlas. */
export function RolePortrait({ role }: { role: Role }) {
  const theme = useTheme();
  return (
    <div
      className={'role-portrait portrait-' + role}
      aria-hidden="true"
      style={{ '--portrait-x': COLUMNS[role], '--portrait-y': ROWS[theme] } as CSSProperties}
    />
  );
}
