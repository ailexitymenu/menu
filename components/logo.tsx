/** The mark takes the surrounding text colour, so it works on light and dark backgrounds. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 align-middle leading-none font-semibold tracking-[-0.03em] ${className}`}>
      <svg viewBox="13 14 38 37" className="h-[1.15em] w-[1.15em]" aria-hidden="true">
        <path d="M14 47 28 15h8l14 32h-9l-9-22-9 22z" fill="currentColor" />
        <circle cx="32" cy="45" r="5" fill="#F25623" />
      </svg>
      Ailexity
    </span>
  );
}
