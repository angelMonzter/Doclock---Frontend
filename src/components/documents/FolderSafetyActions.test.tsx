// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { FolderSafetyActions } from './FolderSafetyActions';
import { folderSafetyService } from '@/services/documents/folderSafetyService';

const auth = vi.hoisted(() => ({ allowed: true }));
vi.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({
    user: {
      id: 'user',
      permissions: {
        puede_gestionar_carpetas: true,
        puede_eliminar_carpetas: auth.allowed,
        puede_proteger_carpetas: auth.allowed,
      },
    },
  }),
}));
const clients: QueryClient[] = [];
function mount(protectedFolder = false, compact = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  clients.push(client);
  const folder = {
    id: 'folder',
    name: 'Contratos',
    parentId: null,
    protected: protectedFolder,
  };
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <FolderSafetyActions
          folder={folder}
          compact={compact}
          folders={[folder]}
          onBusyChange={vi.fn()}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
  auth.allowed = true;
});
const summary = {
  nombre: 'Contratos',
  archivos: 3,
  subcarpetas: 2,
  protegida: null,
  revision: 'initial',
};

it('la tarjeta ofrece eliminar y proteger sin omitir la confirmación', async () => {
  vi.spyOn(folderSafetyService, 'preview').mockResolvedValue(summary);
  const remove = vi.spyOn(folderSafetyService, 'remove').mockResolvedValue();
  mount(false, true);
  expect(screen.getByRole('button', { name: 'Proteger carpeta' })).toBeTruthy();
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'Eliminar carpeta' }));
  await screen.findByText(/¿Enviar «Contratos» a papelera/);
  expect(remove).not.toHaveBeenCalled();
});

it.each([0, 3])(
  'siempre confirma con %s archivos; Escape cancela y devuelve el foco',
  async (files) => {
    vi.spyOn(folderSafetyService, 'preview').mockResolvedValue({
      ...summary,
      archivos: files,
      subcarpetas: 0,
    });
    const remove = vi.spyOn(folderSafetyService, 'remove').mockResolvedValue();
    mount();
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Enviar carpeta a papelera' }),
    );
    await screen.findByText(/¿Enviar «Contratos» a papelera/);
    expect(remove).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Enviar carpeta a papelera' }),
      ),
    );
    await user.click(
      screen.getByRole('button', { name: 'Enviar carpeta a papelera' }),
    );
    await screen.findByText(/¿Enviar «Contratos» a papelera/);
    await user.click(
      screen.getByRole('button', { name: 'Confirmar envío a papelera' }),
    );
    await waitFor(() =>
      expect(remove).toHaveBeenCalledWith('folder', 'initial'),
    );
  },
);

it('bloquea un descendiente protegido devuelto por el servidor', async () => {
  vi.spyOn(folderSafetyService, 'preview').mockResolvedValue({
    ...summary,
    protegida: 'Fiscal',
  });
  const remove = vi.spyOn(folderSafetyService, 'remove');
  mount();
  await userEvent.click(
    screen.getByRole('button', { name: 'Enviar carpeta a papelera' }),
  );
  await screen.findByText(/La carpeta «Fiscal» está protegida/);
  expect(
    (
      screen.getByRole('button', {
        name: 'Confirmar envío a papelera',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(remove).not.toHaveBeenCalled();
});

it('no autoriza borrar ni proteger sin permiso específico', async () => {
  auth.allowed = false;
  const preview = vi.spyOn(folderSafetyService, 'preview');
  mount();
  expect(
    (
      screen.getByRole('button', {
        name: 'Enviar carpeta a papelera',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(screen.queryByRole('button', { name: 'Proteger carpeta' })).toBeNull();
  expect(preview).not.toHaveBeenCalled();
});

it('exige desbloqueo explícito incluso para un administrador', async () => {
  const protect = vi.spyOn(folderSafetyService, 'protect').mockResolvedValue();
  mount(true);
  expect(screen.getByText('Protegida contra eliminación')).toBeTruthy();
  expect(
    (
      screen.getByRole('button', {
        name: 'Enviar carpeta a papelera',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  await userEvent.click(
    screen.getByRole('button', { name: 'Desproteger carpeta' }),
  );
  expect(protect).not.toHaveBeenCalled();
  await userEvent.click(
    screen.getByRole('button', { name: 'Confirmar desbloqueo' }),
  );
  await waitFor(() => expect(protect).toHaveBeenCalledWith('folder', false));
});

it('un conflicto exige actualizar el resumen antes de volver a confirmar', async () => {
  const preview = vi
    .spyOn(folderSafetyService, 'preview')
    .mockResolvedValue(summary);
  const remove = vi
    .spyOn(folderSafetyService, 'remove')
    .mockRejectedValueOnce(new Error('El contenido cambió'))
    .mockResolvedValue();
  mount();
  await userEvent.click(
    screen.getByRole('button', { name: 'Enviar carpeta a papelera' }),
  );
  await screen.findByText(/¿Enviar «Contratos» a papelera/);
  await userEvent.click(
    screen.getByRole('button', { name: 'Confirmar envío a papelera' }),
  );
  await screen.findByText('El contenido cambió');
  expect(
    (
      screen.getByRole('button', {
        name: 'Confirmar envío a papelera',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  preview.mockResolvedValue({ ...summary, revision: 'updated', archivos: 4 });
  await userEvent.click(
    screen.getByRole('button', { name: 'Actualizar resumen' }),
  );
  await screen.findByText(/Se incluirán 4 archivos/);
  await userEvent.click(
    screen.getByRole('button', { name: 'Confirmar envío a papelera' }),
  );
  await waitFor(() =>
    expect(remove).toHaveBeenLastCalledWith('folder', 'updated'),
  );
});
