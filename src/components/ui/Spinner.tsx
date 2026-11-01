/** Spinning ring in the current text color. */
export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden="true" className={`shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}
