export interface VyosLoaderProps {
  size?: number;
  className?: string;
  label?: string;
}

export function VyosLoader({
  size = 48,
  className,
  label = 'Loading...',
}: VyosLoaderProps) {
  return (
    <div
      role="status"
      className={['inline-grid grid-cols-2 grid-rows-2 gap-1 p-1', className]
        .filter(Boolean)
        .join(' ')}
      style={{ width: size, height: size }}
    >
      <span className="vyos-loader-tile" aria-hidden="true" />
      <span className="vyos-loader-tile" aria-hidden="true" />
      <span className="vyos-loader-tile" aria-hidden="true" />
      <span className="vyos-loader-tile" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
