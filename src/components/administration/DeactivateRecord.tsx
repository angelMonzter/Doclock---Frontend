import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/Notice';
import { useAuth } from '@/providers/AuthProvider';
import {
  deactivationPermissions,
  deactivationService,
  type DeactivationModule,
} from '@/services/administration/deactivationService';
import type { AdminRecord } from '@/types/administration';

export type DeactivateRecordProps = {
  module: DeactivationModule;
  record: AdminRecord;
  name: string;
  disabled?: boolean;
};

// Acción del módulo administrativo; DataTable permanece libre de servicios y permisos.
export function DeactivateRecord({
  module,
  record,
  name,
  disabled = false,
}: DeactivateRecordProps) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const permission = Boolean(
    user?.permissions[deactivationPermissions[module]],
  );
  const manage = Boolean(
    user?.permissions[
      module === 'categories'
        ? 'puede_gestionar_categorias'
        : ['users', 'roles'].includes(module)
          ? 'puede_gestionar_usuarios'
          : 'puede_gestionar_configuracion'
    ],
  );
  const mutation = useMutation({
    mutationFn: () =>
      deactivationService(module).remove(module, record, user?.name ?? ''),
    onSuccess: async () => {
      setConfirming(false);
      await Promise.all(
        ['control', 'users', 'history', 'documents', 'administration'].map(
          (key) => client.invalidateQueries({ queryKey: [key] }),
        ),
      );
      requestAnimationFrame(() =>
        (
          document.getElementById('admin-edit-' + record.id) ??
          document.querySelector<HTMLElement>('[data-page-heading]')
        )?.focus(),
      );
    },
    retry: false,
  });
  if (
    !record.values.activo &&
    (module === 'fileTypes' || module === 'messages')
  )
    return null;
  const unavailable = disabled || !permission || !manage || mutation.isPending;
  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        disabled={unavailable}
        title={
          !permission ? 'Tu rol no permite eliminar en este módulo.' : undefined
        }
        aria-label={'Eliminar ' + name}
        onClick={() => setConfirming(true)}
      >
        Eliminar
      </Button>
      {confirming && (
        <div
          role="group"
          aria-label={'Confirmar eliminación de ' + name}
          className="delete-confirmation"
        >
          <p>
            ¿Eliminar «{name}»? Quedará inactivo y se conservará su historial.
          </p>
          <div className="form-actions">
            <Button disabled={unavailable} onClick={() => mutation.mutate()}>
              {mutation.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
            </Button>
            <Button
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => {
                setConfirming(false);
                mutation.reset();
                trigger.current?.focus();
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
      {mutation.error && <Notice tone="error">{mutation.error.message}</Notice>}
    </>
  );
}
