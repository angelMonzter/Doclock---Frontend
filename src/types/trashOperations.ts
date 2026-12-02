import type { TrashItem } from './documentActions';
export type TrashState =
  | 'disponible'
  | 'protegido'
  | 'pendiente'
  | 'eliminando'
  | 'eliminado'
  | 'error'
  | 'omitido';
export type TrashRow = TrashItem & {
  path: string;
  deletedAt: string | null;
  deletedBy: string | null;
  bytes: number;
  versions: number;
  batchRoot: string | null;
  blocked: boolean;
  pending: boolean;
  state: TrashState;
  message?: string | null;
};
export type TrashFilter = {
  page: number;
  pageSize: number;
  q: string;
  kind: string;
  state: string;
  sort: string;
};
export type TrashResult = {
  items: TrashRow[];
  total: number;
  limit: number;
  offset: number;
};
export type TrashOperation = TrashResult & {
  id: string;
  state: 'preparada' | 'procesando' | 'terminada';
  count: number;
  files: number;
  folders: number;
  versions: number;
  current: string | null;
  counts: Record<
    'pendiente' | 'eliminando' | 'eliminado' | 'error' | 'omitido',
    number
  >;
};
export interface TrashOperationsService {
  list(filter: TrashFilter, signal?: AbortSignal): Promise<TrashResult>;
  recent(
    signal?: AbortSignal,
  ): Promise<{ id: string | null; available?: boolean }>;
  prepare(selection: string[] | null): Promise<{ id: string }>;
  status(
    id: string,
    filter: TrashFilter,
    signal?: AbortSignal,
  ): Promise<TrashOperation>;
  confirm(id: string): Promise<{ id: string }>;
  retry(id: string): Promise<{ id: string }>;
}
