import { apiRequest } from '@/services/api';
import type {
  TrashFilter,
  TrashOperationsService,
} from '@/types/trashOperations';
function params(filter: TrashFilter) {
  return new URLSearchParams({
    limit: String(filter.pageSize),
    offset: String((filter.page - 1) * filter.pageSize),
    q: filter.q,
    kind: filter.kind,
    state: filter.state,
    sort: filter.sort,
  });
}
export const trashOperationsService: TrashOperationsService = {
  list: (filter, signal) =>
    apiRequest('/papelera?' + params(filter), { signal }),
  recent: (signal) => apiRequest('/papelera/operaciones/reciente', { signal }),
  prepare: (seleccion) =>
    apiRequest('/papelera/operaciones', {
      method: 'POST',
      body: JSON.stringify({ seleccion }),
    }),
  status: (id, filter, signal) =>
    apiRequest(
      `/papelera/operaciones/${encodeURIComponent(id)}?${params(filter)}`,
      { signal },
    ),
  confirm: (id) =>
    apiRequest(`/papelera/operaciones/${encodeURIComponent(id)}/confirmar`, {
      method: 'POST',
      body: '{}',
    }),
  retry: (id) =>
    apiRequest(`/papelera/operaciones/${encodeURIComponent(id)}/reintentar`, {
      method: 'POST',
      body: '{}',
    }),
};
