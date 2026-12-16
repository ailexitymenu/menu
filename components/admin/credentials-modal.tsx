'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { Credentials } from '@/app/admin/actions';
import { SITE_URL, menuUrl } from '@/lib/env';
import { Modal } from '../ui/modal';

type Props = { title: string; details: Credentials; onClose: () => void };

export function CredentialsModal({ title, details, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const message = `${details.name} digital menu\nMenu: ${menuUrl(details.slug)}\nSign in: ${SITE_URL}/login\nEmail: ${details.email}\nTemporary password: ${details.password}`;
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-ink-soft">Send these details to the owner now. The password is shown only once.</p>
      <pre className="mt-4 whitespace-pre-wrap break-all bg-canvas p-4 font-sans text-sm leading-relaxed">{message}</pre>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="btn-outline"
          onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true), () => setCopied(false))}
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy details'}
        </button>
        <button type="button" className="btn-primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
