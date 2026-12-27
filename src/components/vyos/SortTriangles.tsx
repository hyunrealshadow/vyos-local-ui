interface SortTrianglesProps {
  active: boolean;
  dir: 'asc' | 'desc';
}

export function SortTriangles({ active, dir }: SortTrianglesProps) {
  const upFill = active && dir === 'asc' ? '#FF9101' : '#A3AEB3';
  const downFill = active && dir === 'desc' ? '#FF9101' : '#A3AEB3';

  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M6 2L9 5H3L6 2Z" fill={upFill} />
      <path d="M6 10L9 7H3L6 10Z" fill={downFill} />
    </svg>
  );
}
