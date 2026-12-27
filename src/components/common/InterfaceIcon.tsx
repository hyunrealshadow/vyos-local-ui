export function InterfaceIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.20 3.20 L1.60 3.20 L1.60 12.80 L3.20 12.80 L3.20 11.20 L4.80 11.20 L4.80 12.80 L13.60 12.80 L13.60 11.20 L14.40 11.20 L14.40 4.00 L3.20 4.00 L3.20 3.20 Z M12.80 5.60 L11.20 5.60 L11.20 7.20 L12.80 7.20 L12.80 5.60 Z" />
    </svg>
  );
}
