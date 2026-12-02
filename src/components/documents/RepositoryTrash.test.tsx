// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RepositoryTrash } from './RepositoryTrash';
import { trashOperationsService as service } from '@/services/documents/trashOperationsService';
const auth = vi.hoisted(() => ({ allowed: true }));
vi.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({
    user: {
      id: 'admin',
      permissions: {
        puede_ver_archivos: true,
        puede_vaciar_papelera: auth.allowed,
        puede_eliminar_archivos: true,
      },
    },
  }),
}));
const item = {
  id: 'FILE000001',
  kind: 'archivos' as const,
  name: 'Contrato.pdf',
  path: 'Contratos',
  deletedAt: '2026-12-02',
  deletedBy: 'Administrador',
  bytes: 100,
  versions: 2,
  batchRoot: null,
  blocked: false,
  pending: false,
  state: 'disponible' as const,
};
const page = { items: [item], total: 1, limit: 25, offset: 0 };
const operation = {
  ...page,
  id: 'operation',
  state: 'preparada' as const,
  count: 1,
  files: 1,
  folders: 0,
  versions: 2,
  current: null,
  counts: { pendiente: 1, eliminando: 0, eliminado: 0, error: 0, omitido: 0 },
};
const clients: QueryClient[] = [];
async function mount() {
  vi.spyOn(service, 'list').mockResolvedValue(page);
  vi.spyOn(service, 'recent').mockResolvedValue({ id: null });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(client);
  render(
    <QueryClientProvider client={client}>
      <RepositoryTrash />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByText('Papelera', { selector: 'summary' }));
  await screen.findByText('Contrato.pdf', { selector: 'strong' });
  return user;
}
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
  auth.allowed = true;
});
it('muestra datos y requiere resumen y confirmación antes de borrar', async () => {
  vi.spyOn(service, 'prepare').mockResolvedValue({ id: 'operation' });
  vi.spyOn(service, 'status').mockResolvedValue(operation);
  const confirm = vi
    .spyOn(service, 'confirm')
    .mockResolvedValue({ id: 'operation' });
  const user = await mount();
  expect(screen.getByText('Contratos')).toBeTruthy();
  await user.click(
    screen.getByRole('button', { name: 'Eliminar Contrato.pdf' }),
  );
  await screen.findByRole('button', {
    name: 'Confirmar eliminación definitiva',
  });
  expect(service.prepare).toHaveBeenCalledWith(['archivos:FILE000001']);
  expect(confirm).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Cancelar' }));
  await waitFor(() =>
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Vaciar papelera' }),
    ),
  );
});
it('deniega vaciado sin permiso y conserva consulta y restauración', async () => {
  auth.allowed = false;
  await mount();
  expect(
    (
      screen.getByRole('button', {
        name: 'Vaciar papelera',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(
    (
      screen.getByRole('button', {
        name: 'Restaurar Contrato.pdf',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
});
it('consultar progreso no vuelve a ejecutar la eliminación', async () => {
  const confirm = vi.spyOn(service, 'confirm');
  vi.spyOn(service, 'prepare').mockResolvedValue({ id: 'operation' });
  vi.spyOn(service, 'status').mockResolvedValue({
    ...operation,
    state: 'procesando',
    current: 'Contrato.pdf',
  });
  const user = await mount();
  await user.click(screen.getByRole('button', { name: 'Vaciar papelera' }));
  await screen.findByText(/Eliminación sin resultado confirmado/);
  await user.click(screen.getByRole('button', { name: 'Actualizar estado' }));
  expect(confirm).not.toHaveBeenCalled();
  expect(
    screen.queryByRole('button', { name: 'Restaurar Contrato.pdf' }),
  ).toBeNull();
});

it('vaciado espera la respuesta y muestra errores finales sin cola ni reintentos automáticos', async () => {
  vi.spyOn(service, 'prepare').mockResolvedValue({ id: 'operation' });
  const status = vi.spyOn(service, 'status').mockResolvedValue(operation);
  let finish!: (value: { id: string }) => void;
  const confirm = vi.spyOn(service, 'confirm').mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const retry = vi.spyOn(service, 'retry');
  const user = await mount();
  await user.click(screen.getByRole('button', { name: 'Vaciar papelera' }));
  await user.click(
    await screen.findByRole('button', {
      name: 'Confirmar eliminación definitiva',
    }),
  );
  expect(
    (screen.getByRole('button', { name: 'Eliminando…' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(
    (screen.getByRole('button', { name: 'Cancelar' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  status.mockResolvedValue({
    ...operation,
    state: 'terminada',
    items: [{ ...item, state: 'error', message: 'Inténtalo más tarde.' }],
    counts: { pendiente: 0, eliminando: 0, eliminado: 0, error: 1, omitido: 0 },
  });
  finish({ id: 'operation' });
  await screen.findByText(/No se pudieron eliminar todos los elementos/);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Reintentar fallidos' }),
  ).toBeNull();
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(retry).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole('button', { name: 'Volver a la papelera' }),
  );
  await screen.findByRole('button', { name: 'Eliminar Contrato.pdf' });
});

it('eliminación individual confirma una vez y muestra el resultado exitoso', async () => {
  const prepare = vi
    .spyOn(service, 'prepare')
    .mockResolvedValue({ id: 'operation' });
  const status = vi.spyOn(service, 'status').mockResolvedValue(operation);
  const confirm = vi.spyOn(service, 'confirm').mockImplementation(async () => {
    status.mockResolvedValue({
      ...operation,
      state: 'terminada',
      items: [
        { ...item, state: 'eliminado', message: 'Eliminación confirmada' },
      ],
      counts: {
        pendiente: 0,
        eliminando: 0,
        eliminado: 1,
        error: 0,
        omitido: 0,
      },
    });
    return { id: 'operation' };
  });
  const user = await mount();
  await user.click(
    screen.getByRole('button', { name: 'Eliminar Contrato.pdf' }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: 'Confirmar eliminación definitiva',
    }),
  );
  await screen.findByText('Eliminación confirmada');
  expect(prepare).toHaveBeenCalledWith(['archivos:FILE000001']);
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/La limpieza continúa/)).toBeNull();
});
