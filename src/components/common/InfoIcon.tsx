interface InfoIconProps {
  className?: string;
}

export function InfoIcon({ className = 'size-3.5' }: InfoIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <circle cx="8" cy="4.75" r="1" fill="#FFFFFF" />
      <rect x="7.15" y="6.8" width="1.7" height="4.8" rx="0.85" fill="#FFFFFF" />
    </svg>
  );
}
