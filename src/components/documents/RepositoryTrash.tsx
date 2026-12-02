import { EmptyTrashActions } from './EmptyTrashActions';
import { useEffect, useRef, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { useDocumentAction } from '@/hooks/documents/useDocumentAction';
import { documentActionsService } from '@/services/documents/documentActionsService';
import { trashOperationsService } from '@/services/documents/trashOperationsService';
import type { TrashFilter, TrashRow } from '@/types/trashOperations';
import { DataTable } from '@/components/ui/DataTable';
import { Pagination } from '@/components/ui/Pagination';
import { TextField } from '@/components/ui/TextField';
import { SelectField } from '@/components/ui/SelectField';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/Notice';
import { FolderProtectionBadge } from './FolderProtectionBadge';
import { formatBytes } from '@/lib/format';

const initial: TrashFilter = {
  page: 1,
  pageSize: 25,
  q: '',
  kind: '',
  state: '',
  sort: 'recent',
};
const labels = {
  disponible: 'Disponible',
  protegido: 'Protegido',
  pendiente: 'Pendiente',
  eliminando: 'Eliminando',
  eliminado: 'Eliminado',
  error: 'Error',
  omitido: 'Omitido',
};
const keyOf = (row: TrashRow) => `${row.kind}:${row.id}`;

export function RepositoryTrash() {
  const { user } = useAuth();
  const client = useQueryClient();
  const allowed = Boolean(user?.permissions.puede_vaciar_papelera);
  const [open, setOpen] = useState(false);
  const [legacyBusy, setLegacyBusy] = useState(false);
  const [filter, setFilter] = useState(initial);
  const [selection, setSelection] = useState<string[]>([]);
  const [operationId, setOperationId] = useState<string | null>(null);
  const [observedAt, setObservedAt] = useState(Date.now());
  const confirmation = useRef<HTMLDivElement>(null);
  const emptyButton = useRef<HTMLButtonElement>(null);
  const recent = useQuery({
    queryKey: ['trashRecent', user?.id],
    queryFn: ({ signal }) => trashOperationsService.recent(signal),
    enabled: open && allowed,
    retry: false,
  });
  const tracking = recent.data?.available !== false;
  const operation = useQuery({
    queryKey: ['trashOperation', user?.id, operationId, filter],
    queryFn: ({ signal }) =>
      trashOperationsService.status(operationId!, filter, signal),
    enabled: open && allowed && Boolean(operationId),
    retry: false,
    refetchInterval: (query) =>
      query.state.status !== 'error' &&
      query.state.data?.state === 'procesando' &&
      Date.now() - observedAt < 30 * 60_000
        ? 2000
        : false,
    refetchIntervalInBackground: false,
  });
  const listing = useQuery({
    queryKey: ['documentTrash', user?.id, filter],
    queryFn: ({ signal }) => trashOperationsService.list(filter, signal),
    enabled:
      open && Boolean(user?.permissions.puede_ver_archivos) && !operationId,
    placeholderData: keepPreviousData,
  });
  const data = operationId ? operation.data : listing.data;
  const working = operation.data?.state === 'procesando';
  const prepared = operation.data?.state === 'preparada';
  const mutation = useMutation({
    mutationFn: async ({
      mode,
      keys,
    }: {
      mode: 'prepare' | 'confirm' | 'retry';
      keys?: string[] | null;
    }) => {
      if (!allowed) throw new Error('Tu rol no permite vaciar la papelera.');
      if (mode === 'prepare')
        return trashOperationsService.prepare(keys ?? null);
      if (!operationId) throw new Error('Consulta el resumen de eliminación.');
      return mode === 'confirm'
        ? trashOperationsService.confirm(operationId)
        : trashOperationsService.retry(operationId);
    },
    onSuccess: async ({ id }) => {
      setOperationId(id);
      setObservedAt(Date.now());
      setSelection([]);
      setFilter(initial);
      await client.invalidateQueries({ queryKey: ['trashOperation'] });
      await client.invalidateQueries({ queryKey: ['trashRecent'] });
    },
    retry: false,
  });
  const restore = useDocumentAction(async (row: TrashRow) => {
    if (
      !user?.permissions[
        row.kind === 'carpetas'
          ? 'puede_gestionar_carpetas'
          : 'puede_eliminar_archivos'
      ]
    )
      throw new Error('Tu rol no permite restaurar este elemento.');
    await documentActionsService.restore(row.kind, row.id);
  });
  useEffect(() => {
    if (data && !listing.isPlaceholderData) {
      const last = Math.max(1, Math.ceil(data.total / filter.pageSize));
      if (filter.page > last)
        setFilter((current) => ({ ...current, page: last }));
    }
  }, [data, listing.isPlaceholderData, filter.page, filter.pageSize]);
  useEffect(() => {
    if (prepared) confirmation.current?.focus();
  }, [prepared]);
  useEffect(() => {
    if (operation.data?.state === 'terminada') {
      void client.invalidateQueries({ queryKey: ['documentTrash'] });
      void client.invalidateQueries({ queryKey: ['documents'] });
    }
  }, [operation.data?.state, client]);
  function reset() {
    setOperationId(null);
    setSelection([]);
    setFilter(initial);
    mutation.reset();
    void listing.refetch();
    requestAnimationFrame(() => emptyButton.current?.focus());
  }
  function change(field: keyof TrashFilter, value: string | number) {
    setFilter((current) => ({
      ...current,
      [field]: value,
      ...(field !== 'page' ? { page: 1 } : {}),
    }));
    setSelection([]);
  }
  if (!user?.permissions.puede_ver_archivos) return null;
  const busy = mutation.isPending || restore.isPending || legacyBusy;
  const loading = operationId ? operation.isFetching : listing.isFetching;
  const error = operationId ? operation.error : listing.error;
  const rows =
    !operationId && listing.isPlaceholderData ? [] : (data?.items ?? []);
  const done = operation.data
    ? operation.data.counts.eliminado +
      operation.data.counts.error +
      operation.data.counts.omitido
    : 0;
  return (
    <details
      className="panel"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Papelera</summary>
      <p>
        Consulta la ubicación original y restaura primero la carpeta principal
        del lote. El tamaño incluye todas las versiones del archivo. Eliminar
        definitivamente no permite recuperar los datos.
      </p>
      {!allowed && (
        <p className="muted-text">Tu rol no permite vaciar la papelera.</p>
      )}
      {recent.error && allowed && (
        <Notice tone="error">
          No se pudo consultar el seguimiento de limpieza.{' '}
          {recent.error.message}
        </Notice>
      )}
      {error && (
        <Notice tone="error">
          {error.message}
          <Button
            onClick={() => {
              setObservedAt(Date.now());
              void (operationId ? operation.refetch() : listing.refetch());
            }}
          >
            Actualizar estado
          </Button>
        </Notice>
      )}
      {(mutation.error || restore.error) && (
        <Notice tone="error">
          {mutation.error?.message ?? restore.error?.message}
        </Notice>
      )}
      {restore.isSuccess && (
        <Notice tone="success">Elemento restaurado.</Notice>
      )}
      {!tracking && allowed && (
        <>
          <Notice>
            El seguimiento de eliminación está pendiente de activación. Puedes
            seguir usando la limpieza actual y restaurar elementos.
          </Notice>
          <EmptyTrashActions
            total={data?.total ?? 0}
            pending={data?.items.filter((item) => item.pending).length ?? 0}
            busy={loading || restore.isPending}
            onBusyChange={setLegacyBusy}
          />
        </>
      )}
      {!operationId && tracking && (
        <div className="form-actions">
          <Button
            ref={emptyButton}
            disabled={
              !allowed || busy || loading || Boolean(error) || !data?.total
            }
            onClick={() => mutation.mutate({ mode: 'prepare' })}
          >
            Vaciar papelera
          </Button>
          <Button
            variant="secondary"
            disabled={!allowed || busy || !selection.length}
            onClick={() =>
              mutation.mutate({ mode: 'prepare', keys: selection })
            }
          >
            Eliminar seleccionados ({selection.length})
          </Button>
          {recent.data?.id && (
            <Button
              variant="secondary"
              onClick={() => {
                setOperationId(recent.data!.id);
                setObservedAt(Date.now());
                setFilter(initial);
              }}
            >
              Ver última limpieza
            </Button>
          )}
        </div>
      )}
      {prepared && operation.data && (
        <div
          ref={confirmation}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !busy) reset();
          }}
        >
          <Notice>
            Se procesarán {operation.data.files} archivos,{' '}
            {operation.data.folders} carpetas y {operation.data.versions}{' '}
            versiones. Se omitirán {operation.data.counts.omitido} elementos
            protegidos o con contenido activo. Las carpetas seleccionadas
            incluyen su contenido. Los elementos que lleguen después no se
            incluyen. Esta eliminación es definitiva.
          </Notice>
          <div className="form-actions">
            <Button
              disabled={
                busy ||
                loading ||
                Boolean(error) ||
                !operation.data.counts.pendiente
              }
              onClick={() => mutation.mutate({ mode: 'confirm' })}
            >
              Confirmar eliminación definitiva
            </Button>
            <Button variant="secondary" disabled={busy} onClick={reset}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
      {operation.data && !prepared && (
        <section
          aria-label="Progreso de eliminación"
          className="folder-safety trash-progress"
        >
          <p role="status">
            {working ? 'Eliminación en curso' : 'Revisión finalizada'}: {done}{' '}
            de {operation.data.count} procesados.{' '}
            {operation.data.counts.eliminado} eliminados,{' '}
            {operation.data.counts.error} con error y{' '}
            {operation.data.counts.omitido} omitidos.
          </p>
          <progress
            aria-label="Elementos procesados"
            value={done}
            max={Math.max(operation.data.count, 1)}
          />
          <p>
            {operation.data.current
              ? `Ahora: ${operation.data.current}`
              : working
                ? 'Esperando confirmación del servidor. Si no avanza, contacta al administrador.'
                : 'Las filas conservan el resultado confirmado por el servidor.'}
          </p>
          <div className="form-actions">
            <Button
              variant="secondary"
              disabled={loading}
              onClick={() => {
                setObservedAt(Date.now());
                void operation.refetch();
              }}
            >
              Actualizar estado
            </Button>
            {!working && (
              <Button variant="secondary" onClick={reset}>
                Volver a la papelera
              </Button>
            )}
            {!working && operation.data.counts.error > 0 && (
              <Button
                disabled={busy || !allowed}
                onClick={() => mutation.mutate({ mode: 'retry' })}
              >
                Reintentar fallidos
              </Button>
            )}
          </div>
          <p className="muted-text">
            La limpieza continúa aunque cierres esta página. Puedes volver a
            consultar el resultado con Actualizar estado.
          </p>
        </section>
      )}
      <div className="filter-row">
        <TextField
          label="Buscar en la papelera"
          type="search"
          value={filter.q}
          onChange={(event) => change('q', event.target.value)}
        />
        <SelectField
          label="Tipo"
          value={filter.kind}
          onChange={(event) => change('kind', event.target.value)}
        >
          <option value="">Todos</option>
          <option value="archivos">Archivos</option>
          <option value="carpetas">Carpetas</option>
        </SelectField>
        <SelectField
          label="Estado"
          value={filter.state}
          onChange={(event) => change('state', event.target.value)}
        >
          <option value="">Todos</option>
          {Object.entries(labels).map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Orden"
          value={filter.sort}
          onChange={(event) => change('sort', event.target.value)}
        >
          <option value="recent">Más recientes</option>
          <option value="name">Nombre A-Z</option>
        </SelectField>
      </div>
      {loading && <p role="status">Consultando estado del servidor…</p>}
      <Pagination
        label="Paginación de papelera"
        page={filter.page}
        pageSize={filter.pageSize}
        total={data?.total ?? 0}
        busy={loading || busy}
        onPageChange={(value) => change('page', value)}
        onPageSizeChange={(value) => change('pageSize', value)}
      />
      <DataTable
        caption={operationId ? 'Resultado de eliminación' : 'Papelera'}
        rows={error ? [] : rows}
        getRowId={keyOf}
        emptyState={
          !loading && !error ? (
            <p>No hay elementos para estos filtros.</p>
          ) : null
        }
        columns={[
          ...(!operationId
            ? [
                {
                  id: 'selection',
                  header: 'Seleccionar',
                  cell: (row: TrashRow) => (
                    <input
                      type="checkbox"
                      aria-label={`Seleccionar ${row.name}`}
                      disabled={!allowed || !tracking || busy || row.blocked}
                      checked={selection.includes(keyOf(row))}
                      onChange={(event) =>
                        setSelection((current) =>
                          event.target.checked
                            ? [...current, keyOf(row)]
                            : current.filter((key) => key !== keyOf(row)),
                        )
                      }
                    />
                  ),
                },
              ]
            : []),
          {
            id: 'name',
            header: 'Elemento',
            cell: (row) => (
              <>
                <strong>{row.name}</strong>
                <p>{row.kind === 'carpetas' ? 'Carpeta' : 'Archivo'}</p>
                {row.batchRoot && (
                  <small>
                    {row.batchRoot === row.id
                      ? 'Raíz del lote: restaura su contenido junto'
                      : 'Pertenece a un lote: restaura primero su carpeta principal'}
                  </small>
                )}
              </>
            ),
          },
          { id: 'path', header: 'Ubicación original', cell: (row) => row.path },
          {
            id: 'size',
            header: 'Tamaño y versiones',
            cell: (row) =>
              row.kind === 'carpetas'
                ? 'Contenido incluido en sus archivos'
                : `${formatBytes(row.bytes)} · ${row.versions} versiones`,
          },
          {
            id: 'date',
            header: 'Enviado a papelera',
            cell: (row) => (
              <>
                {row.deletedAt ?? 'Sin fecha'}
                <p>{row.deletedBy ?? 'Usuario no disponible'}</p>
              </>
            ),
          },
          {
            id: 'state',
            header: 'Estado',
            cell: (row) => (
              <>
                {row.blocked ? <FolderProtectionBadge /> : labels[row.state]}
                {row.message && <p>{row.message}</p>}
              </>
            ),
          },
          ...(!operationId
            ? [
                {
                  id: 'actions',
                  header: 'Acciones',
                  cell: (row: TrashRow) => (
                    <div className="form-actions">
                      <Button
                        variant="secondary"
                        disabled={
                          busy ||
                          row.pending ||
                          !user?.permissions[
                            row.kind === 'carpetas'
                              ? 'puede_gestionar_carpetas'
                              : 'puede_eliminar_archivos'
                          ]
                        }
                        aria-label={`Restaurar ${row.name}`}
                        onClick={() => restore.mutate(row)}
                      >
                        Restaurar
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={!allowed || !tracking || busy || row.blocked}
                        aria-label={`Eliminar ${row.name}`}
                        onClick={() =>
                          mutation.mutate({
                            mode: 'prepare',
                            keys: [keyOf(row)],
                          })
                        }
                      >
                        Eliminar
                      </Button>
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />
    </details>
  );
}
