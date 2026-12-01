import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { LockKeyhole, LockKeyholeOpen, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/Notice';
import { useAuth } from '@/providers/AuthProvider';
import { useDocumentAction } from '@/hooks/documents/useDocumentAction';
import { folderSafetyService } from '@/services/documents/folderSafetyService';
import { folderTrail } from '@/models/documents';
import type { Folder } from '@/types/documents';
import { FolderProtectionBadge } from './FolderProtectionBadge';

type FolderSafetyActionsProps = {
  folder: Folder;
  folders: Folder[];
  busy?: boolean;
  onBusyChange?: (busy: boolean) => void;
  compact?: boolean;
};

export function FolderSafetyActions({
  folder,
  folders,
  busy = false,
  onBusyChange,
  compact = false,
}: FolderSafetyActionsProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = Boolean(user?.permissions.puede_gestionar_carpetas);
  const canDelete =
    canManage && Boolean(user?.permissions.puede_eliminar_carpetas);
  const canProtect =
    canManage && Boolean(user?.permissions.puede_proteger_carpetas);
  const protection = folderTrail(folders, folder.id).find(
    (item) => item.protected,
  );
  const [mode, setMode] = useState<'delete' | 'protect' | null>(null);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const protectTrigger = useRef<HTMLButtonElement>(null);
  const lastAction = useRef<'delete' | 'protect'>('delete');
  const confirmation = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const preview = useQuery({
    queryKey: ['folderDeletionPreview', folder.id, user?.id],
    queryFn: ({ signal }) => folderSafetyService.preview(folder.id, signal),
    enabled: mode === 'delete' && canDelete,
    staleTime: 0,
    retry: false,
  });
  const action = useDocumentAction(async (operation: 'delete' | 'protect') => {
    if (operation === 'delete') {
      if (
        !canDelete ||
        !preview.data ||
        preview.isFetching ||
        preview.isError ||
        preview.data.protegida
      ) {
        throw new Error(
          'Actualiza el resumen y verifica tus permisos antes de continuar.',
        );
      }
      await folderSafetyService.remove(folder.id, preview.data.revision);
      navigate(
        folder.parentId
          ? `/documentos?carpeta=${encodeURIComponent(folder.parentId)}`
          : '/documentos',
      );
    } else {
      if (!canProtect) {
        throw new Error(
          'Tu rol no permite modificar la protección de carpetas.',
        );
      }
      await folderSafetyService.protect(folder.id, !folder.protected);
      setMode(null);
    }
  });
  useEffect(() => {
    onBusyChange?.(action.isPending);
  }, [action.isPending, onBusyChange]);
  useEffect(() => {
    if (mode) confirmation.current?.focus();
  }, [mode]);
  useEffect(() => {
    if (action.isError || action.isSuccess) feedback.current?.focus();
  }, [action.isError, action.isSuccess]);
  function cancel() {
    setMode(null);
    action.reset();
    requestAnimationFrame(() =>
      (lastAction.current === 'delete'
        ? deleteTrigger
        : protectTrigger
      ).current?.focus(),
    );
  }
  return (
    <section
      className={`folder-safety${compact ? ' folder-safety-compact' : ''}`}
      aria-label="Protección y eliminación de carpeta"
    >
      {protection && (
        <FolderProtectionBadge inherited={protection.id !== folder.id} />
      )}
      <div ref={feedback} tabIndex={-1}>
        {action.error && <Notice tone="error">{action.error.message}</Notice>}
        {action.isSuccess && (
          <Notice tone="success">Protección actualizada.</Notice>
        )}
      </div>
      {!canDelete && (
        <p className="muted-text">
          Tu rol no permite eliminar carpetas y su contenido.
        </p>
      )}
      {mode ? (
        <div
          ref={confirmation}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !action.isPending) {
              event.stopPropagation();
              cancel();
            }
          }}
        >
          {mode === 'delete' ? (
            <>
              {preview.isFetching && (
                <p role="status">Consultando el contenido de la carpeta…</p>
              )}
              {preview.error && (
                <Notice tone="error">{preview.error.message}</Notice>
              )}
              {preview.data && !preview.isFetching && !preview.isError && (
                <Notice>
                  {preview.data.protegida ? (
                    <>
                      La carpeta «{preview.data.protegida}» está protegida.
                      Debes desprotegerla antes de continuar.
                    </>
                  ) : (
                    <>
                      ¿Enviar «{preview.data.nombre}» a papelera?{' '}
                      {preview.data.archivos + preview.data.subcarpetas === 0
                        ? 'Esta carpeta está vacía de contenido activo.'
                        : `Se incluirán ${preview.data.archivos} archivos y ${preview.data.subcarpetas} subcarpetas, incluidos los niveles interiores.`}{' '}
                      Podrás restaurarlos juntos. El contenido que ya estaba en
                      papelera no se recuperará con esta operación.
                    </>
                  )}
                </Notice>
              )}
              {(preview.isError || action.isError) && (
                <Button
                  variant="secondary"
                  disabled={preview.isFetching || action.isPending}
                  onClick={() => {
                    action.reset();
                    void preview.refetch();
                  }}
                >
                  Actualizar resumen
                </Button>
              )}
            </>
          ) : (
            <Notice>
              {folder.protected
                ? `¿Quitar la protección de «${folder.name}»? Su contenido podrá eliminarse si no hay otra protección superior.`
                : `¿Proteger «${folder.name}»? Se impedirá eliminar o mover la carpeta y su contenido. La lectura y la carga conservarán sus permisos actuales.`}
            </Notice>
          )}
          <div className="form-actions">
            <Button
              disabled={
                busy ||
                action.isPending ||
                (mode === 'delete'
                  ? !canDelete ||
                    Boolean(protection) ||
                    !preview.data ||
                    preview.isFetching ||
                    preview.isError ||
                    Boolean(preview.data.protegida) ||
                    action.isError
                  : !canProtect)
              }
              onClick={() => action.mutate(mode)}
            >
              {action.isPending
                ? 'Procesando…'
                : mode === 'delete'
                  ? 'Confirmar envío a papelera'
                  : folder.protected
                    ? 'Confirmar desbloqueo'
                    : 'Confirmar protección'}
            </Button>
            <Button
              variant="secondary"
              disabled={action.isPending}
              onClick={cancel}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          <Button
            ref={deleteTrigger}
            variant="ghost"
            disabled={busy || !canDelete || Boolean(protection)}
            onClick={() => {
              lastAction.current = 'delete';
              action.reset();
              setMode('delete');
            }}
          >
            <Trash2 size={17} aria-hidden="true" />
            {compact ? 'Eliminar carpeta' : 'Enviar carpeta a papelera'}
          </Button>
          {canProtect && (
            <Button
              ref={protectTrigger}
              variant="secondary"
              disabled={busy}
              onClick={() => {
                lastAction.current = 'protect';
                action.reset();
                setMode('protect');
              }}
            >
              {folder.protected ? (
                <LockKeyholeOpen
                  className="folder-lock-icon"
                  size={17}
                  aria-hidden="true"
                />
              ) : (
                <LockKeyhole
                  className="folder-lock-icon"
                  size={17}
                  aria-hidden="true"
                />
              )}
              {folder.protected ? 'Desproteger carpeta' : 'Proteger carpeta'}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
