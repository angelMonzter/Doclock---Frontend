import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/Notice';
import { useState } from 'react';
import { Link } from 'react-router';
import type { PendingUpload } from '@/types/documentActions';

export function PendingUploads({
  busy = false,
  onResume,
}: {
  busy?: boolean;
  onResume: (pending: PendingUpload) => void;
}) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['pendingUploads', user?.id],
    queryFn: ({ signal }) => apiRequest<PendingUpload[]>('/cargas', { signal }),
    enabled: Boolean(user?.permissions.puede_subir_archivos),
    retry: false,
  });
  const cancel = useMutation({
    mutationFn: (id: string) =>
      apiRequest('/cargas/' + id, { method: 'DELETE' }),
    onSuccess: async () => {
      setSelected(null);
      await client.invalidateQueries({ queryKey: ['pendingUploads'] });
    },
  });
  if (!query.data?.length && !query.error) return null;
  return (
    <details className="panel">
      <summary>Cargas pendientes de reanudar</summary>
      <p>
        Recupera los datos de una carga y vuelve a seleccionar los archivos para
        continuar. Puedes descartar una carga pendiente para liberar su lugar;
        los temporales se retiran durante la limpieza del servidor.
      </p>
      {query.error && (
        <Notice tone="error">
          No se pudieron consultar las cargas pendientes.{' '}
          <Button onClick={() => query.refetch()}>Reintentar</Button>
        </Notice>
      )}
      {cancel.error && <Notice tone="error">{cancel.error.message}</Notice>}
      {query.data?.map((item) => (
        <div key={item.id}>
          <p>{item.names.join(', ')}</p>
          {item.target ? (
            <p>
              <Link
                to={'/documentos?documento=' + encodeURIComponent(item.target)}
              >
                Continuar en versiones del documento
              </Link>{' '}
              · Comentario: {item.comment || 'Sin comentario'}
            </p>
          ) : (
            <Button
              disabled={busy || cancel.isPending}
              variant="secondary"
              onClick={() => onResume(item)}
            >
              Preparar reanudación
            </Button>
          )}
          {selected === item.id ? (
            <div className="form-actions">
              <Button
                disabled={busy || cancel.isPending}
                onClick={() => cancel.mutate(item.id)}
              >
                Confirmar descarte
              </Button>
              <Button
                disabled={cancel.isPending}
                variant="ghost"
                onClick={() => setSelected(null)}
              >
                Volver
              </Button>
            </div>
          ) : (
            <Button
              disabled={busy || cancel.isPending}
              variant="ghost"
              onClick={() => setSelected(item.id)}
            >
              Descartar carga pendiente
            </Button>
          )}
        </div>
      ))}
    </details>
  );
}
