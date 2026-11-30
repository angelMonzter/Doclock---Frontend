// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { UploadStatistics } from './UploadStatistics';
import { statisticsService } from '@/services/documents/statisticsService';
vi.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 'user', permissions: { puede_ver_archivos: true } },
  }),
}));
vi.mock('@/services/documents/statisticsService', () => ({
  statisticsService: { get: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it('cambia rango, muestra detalle con teclado y conserva tabla accesible', async () => {
  vi.mocked(statisticsService.get).mockResolvedValue({
    current: { uploads: 2, bytes: 500, versions: 1 },
    previous: { uploads: 0, bytes: 0, versions: 0 },
    series: [{ day: '2026-11-25', uploads: 2, bytes: 500 }],
    categories: [],
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <UploadStatistics />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const bar = await screen.findByRole('button', {
    name: /2026-11-25: 2 cargas/,
  });
  const user = userEvent.setup();
  bar.focus();
  await user.keyboard('{Enter}');
  expect(bar.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('table', { hidden: true })).toBeTruthy();
  await user.selectOptions(screen.getByLabelText('Período'), '7');
  expect(statisticsService.get).toHaveBeenCalledTimes(2);
  await user.selectOptions(screen.getByLabelText('Período'), 'custom');
  await user.clear(screen.getByLabelText('Desde'));
  await user.type(screen.getByLabelText('Desde'), '2026-11-26');
  await user.clear(screen.getByLabelText('Hasta'));
  await user.type(screen.getByLabelText('Hasta'), '2026-11-25');
  await user.click(screen.getByRole('button', { name: 'Aplicar' }));
  expect(
    screen.getByText('Selecciona un período de 1 a 366 días.'),
  ).toBeTruthy();
  client.clear();
});
