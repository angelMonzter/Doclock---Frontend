import { apiRequest } from '@/services/api';
import type { FolderSafetyService } from '@/types/folderSafety';

const folderPath = (id: string) => '/carpetas/' + encodeURIComponent(id);

export const folderSafetyService: FolderSafetyService = {
  preview: (id, signal) =>
    apiRequest(folderPath(id) + '/eliminacion', { signal }),
  async remove(id, revision) {
    await apiRequest(folderPath(id), {
      method: 'DELETE',
      body: JSON.stringify({ revision }),
    });
  },
  async protect(id, protectedFolder) {
    await apiRequest(folderPath(id) + '/proteccion', {
      method: 'PATCH',
      body: JSON.stringify({ protegida: protectedFolder }),
    });
  },
};
