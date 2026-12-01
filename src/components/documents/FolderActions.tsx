import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/TextField';
import { SelectField } from '@/components/ui/SelectField';
import { Notice } from '@/components/ui/Notice';
import { useAuth } from '@/providers/AuthProvider';
import { useDocumentAction } from '@/hooks/documents/useDocumentAction';
import { repositoryService } from '@/services/documents/repositoryService';
import { FolderSafetyActions } from './FolderSafetyActions';
import { folderTrail } from '@/models/documents';
import type { Folder } from '@/types/documents';

//code mode S3
export function FolderActions({
  folder,
  folders,
}: {
  folder: Folder;
  folders: Folder[];
}) {
  const { user } = useAuth();
  const canManage = Boolean(user?.permissions.puede_gestionar_carpetas);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const protectedBranch = folders.some(
    (item) =>
      item.protected &&
      (folderTrail(folders, item.id).some(
        (parent) => parent.id === folder.id,
      ) ||
        folderTrail(folders, folder.id).some(
          (parent) => parent.id === item.id,
        )),
  );
  const [draft, setDraft] = useState(folder);

  const action = useDocumentAction(async () => {
    if (!canManage || protectedBranch) return;
    await repositoryService.updateFolder(draft);
  });
  return (
    <details className="panel">
      <summary>Administrar esta carpeta</summary>
      {!canManage && (
        <p className="muted-text">
          Tu rol no permite modificar ni enviar carpetas a papelera.
        </p>
      )}
      {action.error && <Notice tone="error">{action.error.message}</Notice>}
      {action.isSuccess && <Notice tone="success">Carpeta actualizada.</Notice>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          action.mutate();
        }}
      >
        <fieldset
          disabled={
            action.isPending || safetyBusy || !canManage || protectedBranch
          }
          className="metadata-fields"
        >
          <TextField
            label="Nombre"
            required
            maxLength={150}
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
          <SelectField
            label="Carpeta padre"
            value={draft.parentId ?? ''}
            onChange={(event) =>
              setDraft({ ...draft, parentId: event.target.value || null })
            }
          >
            <option value="">Raíz</option>
            {folders
              .filter(
                (item) =>
                  !folderTrail(folders, item.id).some(
                    (parent) => parent.id === folder.id,
                  ),
              )
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </SelectField>
          <Button type="submit">
            {action.isPending ? 'Guardando…' : 'Guardar carpeta'}
          </Button>
        </fieldset>
      </form>
      {protectedBranch && (
        <p className="muted-text">
          La protección de esta carpeta, una superior o una interior impide
          cambiar su nombre y ubicación.
        </p>
      )}
      <FolderSafetyActions
        folder={folder}
        folders={folders}
        busy={action.isPending}
        onBusyChange={setSafetyBusy}
      />
    </details>
  );
}
