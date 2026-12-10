import { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { onlineDatabase, onlineUser } from './firebase';
import type { PrivateCard, PublicRoom } from './types';

export function useRoom(code: string | null) {
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [card, setCard] = useState<PrivateCard | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRoom(null);
    setCard(null);
    setUid(null);
    setError(null);
    if (!code || !onlineDatabase) return;
    const database = onlineDatabase;
    let active = true;
    let stopRoom: () => void = () => {};
    let stopCard: () => void = () => {};
    void onlineUser()
      .then((user) => {
        if (!active) return;
        setUid(user.uid);
        stopRoom = onValue(
          ref(database, `rooms/${code}/public`),
          (snapshot) => {
            if (!active) return;
            if (!snapshot.exists()) { setRoom(null); setCard(null); setError('This room no longer exists.'); }
            else {
              const value = snapshot.val() as PublicRoom;
              setRoom({ ...value, phaseVersion: value.phaseVersion ?? 0, roleCounts: value.roleCounts ?? { undercover: 0, mrWhite: 1 }, speakingOrder: value.speakingOrder ?? [], readyUids: value.readyUids ?? [], votedUids: value.votedUids ?? [] });
              setError(null);
            }
          },
          () => { if (active) setError('The room could not be loaded.'); },
        );
        stopCard = onValue(ref(database, `rooms/${code}/private/${user.uid}`), (snapshot) => {
          if (active) {
            const value = snapshot.val() as PrivateCard | null;
            setCard(value ? { ...value, word: value.word ?? null } : null);
          }
        }, () => { if (active) { setCard(null); setError('Your private card could not be loaded.'); } });
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not connect.'); });
    return () => {
      active = false;
      stopRoom();
      stopCard();
    };
  }, [code]);

  return { room, card, uid, error };
}
