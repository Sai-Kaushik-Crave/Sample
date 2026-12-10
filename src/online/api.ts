import type { RoleCounts } from '../game/setup';
import { onlineUser } from './firebase';

export type RoomAction =
  | 'endGame'
  | 'settings'
  | 'create'
  | 'join'
  | 'ready'
  | 'start'
  | 'advance'
  | 'vote'
  | 'closeVote'
  | 'guess'
  | 'nextRound';

interface CommandBody {
  action: RoomAction;
  code?: string;
  name?: string;
  targetUid?: string;
  guess?: string;
  phaseVersion?: number;
  roleCounts?: RoleCounts;
}

interface CommandResult {
  code: string;
}

export async function roomCommand(body: CommandBody): Promise<CommandResult> {
  const user = await onlineUser();
  const token = await user.getIdToken();
  const response = await fetch('/api/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => ({}))) as { code?: string; error?: string };
  if (!response.ok) throw new Error(result.error || 'The room could not be updated.');
  return { code: result.code ?? body.code ?? '' };
}
