// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { PendingUploads } from './PendingUploads';
import { apiRequest } from '@/services/api';
vi.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 'user', permissions: { puede_subir_archivos: true } },
  }),
}));
vi.mock('@/services/api', () => ({ apiRequest: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it('recupera metadatos y exige confirmación antes de descartar una carga', async () => {
  const pending = {
    id: 'pending',
    names: ['informe.pdf'],
    target: null,
    files: [],
    categoryId: 'CATINFO001',
    folderId: null,
    description: 'Original',
  };
  vi.mocked(apiRequest)
    .mockResolvedValueOnce([pending])
    .mockResolvedValueOnce({})
    .mockResolvedValue([]);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const resume = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PendingUploads onResume={resume} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText('Cargas pendientes de reanudar');
  const user = userEvent.setup();
  await user.click(screen.getByText('Cargas pendientes de reanudar'));
  await user.click(
    screen.getByRole('button', { name: 'Preparar reanudación' }),
  );
  expect(resume).toHaveBeenCalledWith(pending);
  await user.click(
    screen.getByRole('button', { name: 'Descartar carga pendiente' }),
  );
  expect(apiRequest).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Confirmar descarte' }));
  await waitFor(() => expect(screen.queryByText('informe.pdf')).toBeNull());
  expect(apiRequest).toHaveBeenCalledWith('/cargas/pending', {
    method: 'DELETE',
  });
  client.clear();
});
