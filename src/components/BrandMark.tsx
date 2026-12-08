export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <polygon
        points="14,2 25,11 14,26 3,11"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="rgba(243, 245, 248, 0.06)"
      />
      <polygon
        points="14,2 21,11 14,20 7,11"
        stroke="var(--accent-primary)"
        strokeWidth="1.25"
        fill="rgba(var(--accent-rgb), 0.16)"
      />
      <line
        x1="14"
        y1="2"
        x2="14"
        y2="26"
        stroke="rgba(243, 245, 248, 0.45)"
        strokeWidth="1"
      />
    </svg>
  );
}
