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

const user = {
  id: 'qa',
  name: 'Revisión',
  email: 'qa@example.test',
  roleId: 'qa',
  role: 'Administrador',
  permissions: {
    puede_ver_archivos: true,
    puede_gestionar_carpetas: true,
    puede_eliminar_carpetas: true,
    puede_proteger_carpetas: true,
  },
};
setToken(null);
authService.me = async () => user;
repositoryService.updateFolder = async () => {};
function Preview() {
  const auth = useAuth();
  const [folder, setFolder] = useState<Folder>({
    id: 'CARPETA001',
    name: 'Contratos',
    parentId: null,
  });
  const [scenario, setScenario] = useState('content');
  useEffect(() => {
    auth.signIn({ token: 'fixture-only', user });
  }, []);
  folderSafetyService.preview = async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (scenario === 'error')
      throw new Error('No se pudo consultar el contenido. Inténtalo de nuevo.');
    return {
      nombre: folder.name,
      archivos: scenario === 'empty' ? 0 : 12,
      subcarpetas: scenario === 'empty' ? 0 : 3,
      protegida: folder.protected ? folder.name : null,
      revision: 'fixture',
    };
  };
  folderSafetyService.protect = async (_id, value) => {
    setFolder((current) => ({ ...current, protected: value }));
  };
  folderSafetyService.remove = async () => {};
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
        title="Contratos"
        description="Revisión con datos simulados, sin acceso a base de datos ni S3."
      />
      <div className="form-actions" style={{ marginBottom: 24 }}>
        <Button onClick={() => setScenario('content')}>Con contenido</Button>
        <Button onClick={() => setScenario('empty')}>Vacía</Button>
        <Button onClick={() => setScenario('error')}>Error de consulta</Button>
      </div>
      <div className="folder-grid" style={{ marginBottom: 24 }}>
        <div className="folder-tile">
          <strong>Documentación fiscal</strong>
          <FolderProtectionBadge />
        </div>
        <div className="folder-tile">
          <strong>Anexos</strong>
          <FolderProtectionBadge inherited />
        </div>
      </div>
      <FolderActions key={scenario} folder={folder} folders={[folder]} />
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
