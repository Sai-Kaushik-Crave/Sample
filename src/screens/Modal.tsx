import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/** Close handlers of the open modals, newest last, so the phone's back button can close the top one. */
const openModals: RefObject<() => void>[] = [];

/** Closes the newest open modal. Returns false when none is open. */
export function closeTopModal(): boolean {
  const top = openModals[openModals.length - 1];
  if (!top) return false;
  top.current();
  return true;
}

interface ModalProps {
  /** Id of the element that names the modal (its title). */
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}

/** A centred card over a dimmed room. Escape, a tap outside the card or the back button close it. */
export function Modal({ labelledBy, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    // showModal traps focus, makes the page behind inert and closes on Escape.
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    openModals.push(close);
    return () => {
      openModals.splice(openModals.indexOf(close), 1);
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card">{children}</div>
    </dialog>,
    document.body,
  );
}
