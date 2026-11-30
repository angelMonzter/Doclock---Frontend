// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  resumableUpload,
  retryUpload,
  uploadPartBytes,
} from './resumableUploadService';
import { setToken } from '@/services/auth/session';
import { ApiError } from '@/services/api';

const local = new Map<string, string>();
beforeEach(() => {
  local.clear();
  setToken('test-' + crypto.randomUUID());
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key),
    setItem: (key: string, value: string) => local.set(key, value),
    removeItem: (key: string) => local.delete(key),
  });
  vi.stubGlobal('navigator', { onLine: true });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  setToken(null);
});

it('reanuda solo partes pendientes y usa el mismo identificador después de perder la respuesta final', async () => {
  const file = new File(
    [new Uint8Array(uploadPartBytes + 12)],
    'documento.pdf',
  );
  const request = {
    files: [{ file, title: 'Documento' }],
    categoryId: 'CATINFO001',
    folderId: null,
    description: '',
  };
  const ids: string[] = [];
  const puts: string[] = [];
  let attempts = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/cargas')) {
        ids.push(JSON.parse(String(init.body)).id);
        return new Response(
          JSON.stringify({
            id: ids[0],
            partBytes: uploadPartBytes,
            received: [[true, attempts > 0]],
            ids: null,
          }),
        );
      }
      if (init.method === 'PUT') {
        puts.push(url);
        expect(new Headers(init.headers).get('Content-Type')).toBe(
          'application/octet-stream',
        );
        return new Response('{}');
      }
      attempts++;
      // Un 409 deja la sesión local para el reintento explícito sin esperar temporizadores.
      return new Response(
        JSON.stringify(
          attempts === 1
            ? { msg: 'Finalización pendiente' }
            : { ids: ['ARCHIVO001'] },
        ),
        { status: attempts === 1 ? 409 : 200 },
      );
    }),
  );
  const progress = vi.fn();
  await expect(
    resumableUpload(request, new AbortController().signal, progress),
  ).rejects.toThrow('Finalización pendiente');
  expect(local.size).toBe(1);
  await expect(
    resumableUpload(request, new AbortController().signal, progress),
  ).resolves.toEqual(['ARCHIVO001']);
  expect(ids[0]).toBe(ids[1]);
  expect(puts).toHaveLength(1);
  expect(puts[0]).toContain('/partes/0/1');
  expect(progress).toHaveBeenLastCalledWith(100);
  expect(local.size).toBe(0);
});

it('no reintenta una prohibición y permite interrumpir mientras no hay conexión', async () => {
  const operation = vi.fn().mockRejectedValue(new ApiError('Sin permiso', 403));
  await expect(
    retryUpload(operation, new AbortController().signal, vi.fn()),
  ).rejects.toThrow('Sin permiso');
  expect(operation).toHaveBeenCalledTimes(1);
  vi.stubGlobal('navigator', { onLine: false });
  const controller = new AbortController();
  const attempt = vi.fn();
  const pending = retryUpload(attempt, controller.signal, vi.fn());
  controller.abort(new Error('pausa'));
  await expect(pending).rejects.toThrow('pausa');
  expect(attempt).not.toHaveBeenCalled();
});

it('reintenta errores transitorios sin repetir operaciones exitosas', async () => {
  vi.useFakeTimers();
  const operation = vi
    .fn()
    .mockRejectedValueOnce(new ApiError('Sin red', 0))
    .mockResolvedValue('ok');
  const result = retryUpload(operation, new AbortController().signal, vi.fn());
  await vi.runAllTimersAsync();
  await expect(result).resolves.toBe('ok');
  expect(operation).toHaveBeenCalledTimes(2);
});
