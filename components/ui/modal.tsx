'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

type ModalProps = { title: string; onClose: () => void; children: React.ReactNode };

/** Native dialog: focus trapping and Escape come from the browser. Mount it to open it. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto bg-white p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white py-2 pl-5 pr-2">
        <h2 id={titleId} className="title min-w-0 break-words">{title}</h2>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-mist">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

type ConfirmProps = {
  title: string;
  body: string;
  action: string;
  busyLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

export function ConfirmModal({ title, body, action, busyLabel = 'Deleting…', onConfirm, onClose }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-ink-soft">{body}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-outline" onClick={onClose}>Keep it</button>
        <button
          type="button"
          className="btn-danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            onClose();
          }}
        >
          {busy ? busyLabel : action}
        </button>
      </div>
    </Modal>
  );
}
