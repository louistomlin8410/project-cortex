/** Minimal Cortex mark: a node with three orbiting connections. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" strokeOpacity="0.45">
        <line x1="16" y1="16" x2="6" y2="9" />
        <line x1="16" y1="16" x2="26" y2="11" />
        <line x1="16" y1="16" x2="13" y2="27" />
        <line x1="6" y1="9" x2="26" y2="11" strokeOpacity="0.18" />
      </g>
      <circle cx="6" cy="9" r="2" fill="currentColor" fillOpacity="0.7" />
      <circle cx="26" cy="11" r="2.5" fill="currentColor" fillOpacity="0.8" />
      <circle cx="13" cy="27" r="1.6" fill="currentColor" fillOpacity="0.6" />
      <circle cx="16" cy="16" r="4" fill="currentColor" />
    </svg>
  );
}
