import { LockKeyhole } from 'lucide-react';

export function FolderProtectionBadge({
  inherited = false,
}: {
  inherited?: boolean;
}) {
  return (
    <span className="folder-protection-badge">
      <LockKeyhole size={16} aria-hidden="true" />
      {inherited
        ? 'Protegida por carpeta superior'
        : 'Protegida contra eliminación'}
    </span>
  );
}
