import { apiRequest } from '@/services/api';
import { administrationService } from './mockAdministrationService';
import type { AdminRecord } from '@/types/administration';

export type DeactivationModule =
  'users' | 'roles' | 'categories' | 'fileTypes' | 'messages';
export const deactivationPermissions: Record<DeactivationModule, string> = {
  users: 'puede_eliminar_archivos',
  roles: 'puede_eliminar_archivos',
  categories: 'puede_eliminar_archivos',
  fileTypes: 'puede_eliminar_archivos',
  messages: 'puede_eliminar_archivos',
};
export interface DeactivationService {
  remove(
    module: DeactivationModule,
    record: AdminRecord,
    actor: string,
  ): Promise<void>;
}
const real: DeactivationService = {
  async remove(module, record) {
    const endpoints = {
      users: 'usuarios',
      roles: 'roles',
      categories: 'categorias',
    };
    if (!(module in endpoints))
      throw new Error('Este módulo no está conectado a la API.');
    await apiRequest(
      '/' +
        endpoints[module as keyof typeof endpoints] +
        '/' +
        encodeURIComponent(record.id),
      { method: 'DELETE' },
    );
  },
};
const demo: DeactivationService = {
  async remove(module, record, actor) {
    await administrationService.save(
      module,
      { ...record.values, activo: false },
      actor,
      record.id,
    );
  },
};
export function deactivationService(
  module: DeactivationModule,
): DeactivationService {
  return module === 'fileTypes' || module === 'messages' ? demo : real;
}
