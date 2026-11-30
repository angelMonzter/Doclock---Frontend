// @vitest-environment jsdom
import { act, renderHook, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useUploadQueue } from './useUploadQueue';
import { documentActionsService } from '@/services/documents/documentActionsService';
import type { PendingUpload } from '@/types/documentActions';

vi.mock('./useDocuments', () => {
  const data = {
    categories: [{ id: 'CATINFO001', name: 'Informes' }],
    policy: {
      extensions: ['pdf'],
      maxBytes: 3e9,
      maxFiles: 10,
      capacityBytes: 1000,
    },
    storageBytes: 1000,
  };
  return {
    useDocuments: () => ({
      data,
      isError: false,
      refetch: async () => ({ data }),
    }),
    useRefreshDocuments: () => vi.fn(),
  };
});
vi.mock('@/services/documents/documentActionsService', () => ({
  documentActionsService: { upload: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('recupera títulos y orden, conserva el ID y permite consultar el recibo con capacidad ya ocupada', async () => {
  const first = new File(['first'], 'primero.pdf');
  const second = new File(['second'], 'segundo.pdf');
  const pending: PendingUpload = {
    id: crypto.randomUUID(),
    names: [first.name, second.name],
    expires: '',
    target: null,
    comment: null,
    categoryId: 'CATINFO001',
    folderId: null,
    description: 'Descripción original',
    files: [
      { name: first.name, size: first.size, title: 'Título uno' },
      { name: second.name, size: second.size, title: 'Título dos' },
    ],
  };
  vi.mocked(documentActionsService.upload).mockResolvedValue([
    'ARCHIVO001',
    'ARCHIVO002',
  ]);
  const { result } = renderHook(() => useUploadQueue());
  act(() => result.current.prepareResume(pending));
  act(() => result.current.addFiles([second, first]));
  await act(() =>
    result.current.submit({
      categoryId: pending.categoryId,
      folderId: null,
      description: pending.description!,
      author: 'Ana',
    }),
  );
  expect(result.current.error).toBe('');
  const request = vi.mocked(documentActionsService.upload).mock.calls[0][0];
  expect(request.resumeId).toBe(pending.id);
  expect(request.files.map((item) => item.title)).toEqual([
    'Título uno',
    'Título dos',
  ]);
  expect(
    result.current.result.map((item) => [item.id, item.originalName]),
  ).toEqual([
    ['ARCHIVO001', 'primero.pdf'],
    ['ARCHIVO002', 'segundo.pdf'],
  ]);
});
