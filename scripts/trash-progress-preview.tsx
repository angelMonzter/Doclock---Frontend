// Vista de revisión aislada: todos los transportes se sustituyen por fixtures.
// No es una entrada de producción ni realiza peticiones a la API.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '../src/providers/AuthProvider';
import { authService } from '../src/services/auth/authService';
import { setToken } from '../src/services/auth/session';
import { folderSafetyService } from '../src/services/documents/folderSafetyService';
import { repositoryService } from '../src/services/documents/repositoryService';
import { AppShell } from '../src/layouts/AppShell';
import { PageHeader } from '../src/components/ui/PageHeader';
import { FolderActions } from '../src/components/documents/FolderActions';
import { FolderProtectionBadge } from '../src/components/documents/FolderProtectionBadge';
import { Button } from '../src/components/ui/button';
import type { Folder } from '../src/types/documents';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '../src/styles/globals.css';
import '../src/styles/workspace.css';
import '../src/styles/components.css';
import '../src/styles/administration.css';

import { RepositoryTrash } from '../src/components/documents/RepositoryTrash';
import { trashOperationsService } from '../src/services/documents/trashOperationsService';
import type { TrashRow, TrashOperation } from '../src/types/trashOperations';
const user = {
  id: 'qa',
  name: 'Revisión',
  email: 'qa@example.test',
  roleId: 'qa',
  role: 'Administrador',
  permissions: {
    puede_ver_archivos: true,
    puede_vaciar_papelera: true,
    puede_eliminar_archivos: true,
    puede_gestionar_carpetas: true,
  },
};
setToken(null);
authService.me = async () => user;
const rows: TrashRow[] = [
  {
    id: 'FILE000001',
    kind: 'archivos',
    name: 'Contrato de mantenimiento.pdf',
    path: 'Proyectos / Contratos',
    deletedAt: '2026-12-02 08:15',
    deletedBy: 'Administrador',
    bytes: 2500000,
    versions: 3,
    batchRoot: null,
    blocked: false,
    pending: false,
    state: 'disponible',
  },
  {
    id: 'FOLDER0001',
    kind: 'carpetas',
    name: 'Planos eléctricos',
    path: 'Proyectos',
    deletedAt: '2026-12-02 08:10',
    deletedBy: 'Administrador',
    bytes: 0,
    versions: 0,
    batchRoot: 'FOLDER0001',
    blocked: true,
    pending: false,
    state: 'protegido',
  },
];
let mode: TrashOperation['state'] = 'preparada';
const simulateError = new URLSearchParams(location.search).has('error');
trashOperationsService.list = async () => ({
  items: rows,
  total: 2,
  limit: 25,
  offset: 0,
});
trashOperationsService.recent = async () => ({ id: null });
trashOperationsService.prepare = async () => {
  mode = 'preparada';
  return { id: 'preview' };
};
trashOperationsService.confirm = async () => {
  mode = 'procesando';
  await new Promise((resolve) => setTimeout(resolve, 700));
  mode = 'terminada';
  return { id: 'preview' };
};
trashOperationsService.retry = async () => ({ id: 'preview' });
trashOperationsService.status = async () => {
  return {
    id: 'preview',
    state: mode,
    items: rows.map((row, index) => ({
      ...row,
      state: index
        ? 'omitido'
        : mode === 'terminada'
          ? simulateError
            ? 'error'
            : 'eliminado'
          : mode === 'procesando'
            ? 'eliminando'
            : 'pendiente',
    })),
    total: 2,
    limit: 25,
    offset: 0,
    count: 2,
    files: 1,
    folders: 1,
    versions: 3,
    current: mode === 'procesando' ? rows[0].name : null,
    counts: {
      pendiente: mode === 'preparada' ? 1 : 0,
      eliminando: mode === 'procesando' ? 1 : 0,
      eliminado: mode === 'terminada' && !simulateError ? 1 : 0,
      error: mode === 'terminada' && simulateError ? 1 : 0,
      omitido: 1,
    },
  };
};
function Preview() {
  const auth = useAuth();
  useEffect(() => {
    auth.signIn({ token: 'fixture-only', user });
  }, []);
  if (!auth.user) return null;
  return (
    <AppShell
      userName={user.name}
      permissions={user.permissions}
      storageBytes={1e9}
      capacityBytes={50e9}
      onSignOut={() => {}}
    >
      <PageHeader
        title="Papelera"
        description="Revisión con datos simulados. No elimina datos reales."
      />
      <RepositoryTrash />
    </AppShell>
  );
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={['/documentos']}>
      <AuthProvider>
        <Preview />
      </AuthProvider>
    </MemoryRouter>
  </QueryClientProvider>,
);
