type Props = { className?: string };

export const WhatsAppIcon = ({ className = 'h-5 w-5' }: Props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15L2 22l5.13-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.17-1.15l-.3-.18-3.04.9.92-2.96-.2-.31a8.2 8.2 0 1 1 6.8 3.7Zm4.5-6.14c-.25-.12-1.46-.72-1.68-.8-.23-.08-.4-.12-.56.12-.16.25-.64.8-.78.97-.15.16-.29.18-.54.06a6.7 6.7 0 0 1-3.36-2.94c-.25-.44.25-.4.72-1.35.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48a.9.9 0 0 0-.66.3c-.23.26-.87.86-.87 2.08s.9 2.41 1.02 2.58c.12.16 1.75 2.67 4.24 3.74 1.58.68 2.2.74 2.98.62.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
  </svg>
);

export const InstagramIcon = ({ className = 'h-5 w-5' }: Props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" />
  </svg>
);

/** Google's own colours and shape, which its sign-in button rules require. */
export const GoogleIcon = ({ className = 'h-5 w-5' }: Props) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** The square veg / non-veg mark used on Indian food packaging. */
export const DietMark = ({ veg, className = 'h-4 w-4' }: Props & { veg: boolean }) => (
  <svg viewBox="0 0 16 16" className={`shrink-0 ${className}`} role="img" aria-label={veg ? 'Veg' : 'Non-veg'}>
    <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke={veg ? '#15803D' : '#B42318'} strokeWidth="1.6" />
    {veg ? <circle cx="8" cy="8" r="3.6" fill="#15803D" /> : <path d="M8 4l4.2 7.4H3.8z" fill="#B42318" />}
  </svg>
);
