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
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M8 1a7 7 0 1 0 0 14A7 7 0 1 0 8 1Zm0 2.75a1 1 0 1 0 0 2 1 1 0 1 0 0-2Zm0 3.05c.47 0 .85.38.85.85v3.1a.85.85 0 0 1-1.7 0v-3.1c0-.47.38-.85.85-.85Z"
      />
    </svg>
  );
}
