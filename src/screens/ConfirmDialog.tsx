import { useId } from 'react';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  icon?: IconName;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A modal card in the game's style, in place of the browser's plain confirm box. */
export function ConfirmDialog({
  icon = 'cards',
  title,
  text,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  return (
    <Modal labelledBy={titleId} onClose={onCancel}>
      <div className="modal-icon">
        <Icon name={icon} size={26} />
      </div>
      <h2 id={titleId} className="modal-title">
        {title}
      </h2>
      <p className="modal-text">{text}</p>
      <div className="modal-actions">
        <button className="button danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button className="button ghost slim" autoFocus onClick={onCancel}>
          {cancelLabel}
        </button>
      </div>
    </Modal>
  );
}
