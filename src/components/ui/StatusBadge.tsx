import type { ReactNode } from 'react';

type StatusBadgeProps = {
  active?: boolean;
  children: ReactNode;
};

/** Presentación del estado; la etiqueta y los datos pertenecen al consumidor. */
export function StatusBadge({ active, children }: StatusBadgeProps) {
  const tone =
    active === undefined ? 'neutral' : active ? 'active' : 'inactive';

  return (
    <span className={`status-badge status-badge-${tone}`}>
      {active !== undefined && (
        <span className="status-badge-dot" aria-hidden="true" />
      )}
      {children}
    </span>
  );
}
