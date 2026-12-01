//code mode control: formulario existente conectado a su endpoint real.
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/providers/AuthProvider';
import { TextField } from '@/components/ui/TextField';
import { TextareaField } from '@/components/ui/TextareaField';
import { CheckboxField } from '@/components/ui/CheckboxField';
import { AdministrationFormFrame } from '@/components/administration/AdministrationFormFrame';
import { useControlForm } from '@/hooks/administration/useControlForm';
import type { AdminRecord } from '@/types/administration';

export type RoleFormProps = {
  record?: AdminRecord;
  onClose: () => void;
  onSaved: () => void;
};

export function RoleForm({ record, onClose, onSaved }: RoleFormProps) {
  const { user } = useAuth();
  const { values, setValue, mutation } = useControlForm(
    'roles',
    record,
    onSaved,
  );

  return (
    <AdministrationFormFrame
      title={(record ? 'Editar' : 'Crear') + ' rol'}
      legend="Datos de rol"
      busy={mutation.isPending}
      error={mutation.error?.message}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <TextField
        id="admin-roles-nombre"
        label="Nombre *"
        type="text"
        value={String(values.nombre ?? '')}
        onChange={(event) => setValue('nombre', event.target.value)}
        required
        maxLength={50}
      />
      <SelectField
        label="Tamaño máximo por archivo"
        value={String(values.maximo_archivo_bytes ?? '')}
        onChange={(event) =>
          setValue('maximo_archivo_bytes', event.target.value)
        }
        disabled={!values.puede_subir_archivos && !values.puede_editar_archivos}
      >
        <option value="">Heredar límite actual del sistema</option>
        {[3_000_000_000, 2_000_000_000, 1_000_000_000, 100_000_000].map(
          (bytes) => (
            <option key={bytes} value={bytes}>
              {bytes === 100_000_000 ? '100 MB' : `${bytes / 1_000_000_000} GB`}{' '}
              por archivo
            </option>
          ),
        )}
      </SelectField>
      <p className="muted-text admin-wide">
        Se aplica el menor límite entre este rol y el sistema. 1 GB equivale a
        1,000 MB. La capacidad total se configura por separado.
      </p>
      <TextareaField
        id="admin-roles-descripcion"
        label="Descripción"
        containerClassName="admin-wide"
        value={String(values.descripcion ?? '')}
        onChange={(event) => setValue('descripcion', event.target.value)}
        maxLength={255}
      />
      <CheckboxField
        id="admin-roles-puede_ver_archivos"
        label="Ver archivos"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_ver_archivos)}
        onChange={(event) =>
          setValue('puede_ver_archivos', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_subir_archivos"
        label="Subir archivos"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_subir_archivos)}
        onChange={(event) =>
          setValue('puede_subir_archivos', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_editar_archivos"
        label="Editar archivos"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_editar_archivos)}
        onChange={(event) =>
          setValue('puede_editar_archivos', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_eliminar_archivos"
        label="Eliminar registros"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_eliminar_archivos)}
        onChange={(event) =>
          setValue('puede_eliminar_archivos', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_gestionar_carpetas"
        label="Gestionar carpetas"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_gestionar_carpetas)}
        onChange={(event) =>
          setValue('puede_gestionar_carpetas', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_gestionar_categorias"
        label="Gestionar categorías"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_gestionar_categorias)}
        onChange={(event) =>
          setValue('puede_gestionar_categorias', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_gestionar_usuarios"
        label="Gestionar usuarios"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_gestionar_usuarios)}
        onChange={(event) =>
          setValue('puede_gestionar_usuarios', event.target.checked)
        }
      />
      <CheckboxField
        id="admin-roles-puede_ver_historial"
        label="Ver historial"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_ver_historial)}
        onChange={(event) =>
          setValue('puede_ver_historial', event.target.checked)
        }
      />
      {(['puede_eliminar_carpetas', 'puede_proteger_carpetas'] as const).map(
        (permission) => (
          <CheckboxField
            key={permission}
            id={'admin-roles-' + permission}
            label={
              permission === 'puede_eliminar_carpetas'
                ? 'Eliminar carpetas y su contenido'
                : 'Proteger y desproteger carpetas'
            }
            containerClassName="admin-checkbox"
            checked={Boolean(values[permission])}
            onChange={(event) => setValue(permission, event.target.checked)}
          />
        ),
      )}
      <p className="muted-text admin-wide">
        Eliminar registros permite eliminar archivos y registros de las tablas.
        Eliminar carpetas y su contenido tiene un permiso independiente. Tanto eliminar como proteger carpetas requieren Gestionar carpetas. Se conserva el historial de cada operación.
      </p>
      <CheckboxField
        id="admin-roles-puede_vaciar_papelera"
        label="Vaciar papelera (eliminación definitiva)"
        containerClassName="admin-checkbox"
        checked={Boolean(values.puede_vaciar_papelera)}
        onChange={(event) =>
          setValue('puede_vaciar_papelera', event.target.checked)
        }
      />
      <p className="muted-text admin-wide">
        Para vaciar la papelera también se necesita el permiso Ver archivos.
        Esta acción no se puede deshacer.
      </p>
      {/* El permiso de configuración se conserva en values, pero no se edita aquí. */}
      <CheckboxField
        id="admin-roles-activo"
        disabled={
          Boolean(record?.values.activo) &&
          !user?.permissions.puede_eliminar_archivos
        }
        label="Activo"
        containerClassName="admin-checkbox"
        checked={Boolean(values.activo)}
        onChange={(event) => setValue('activo', event.target.checked)}
      />
    </AdministrationFormFrame>
  );
}
