import { apiRequest, ApiError } from '@/services/api';
import { getToken } from '@/services/auth/session';
import type { RealUpload } from '@/types/documentActions';

export const uploadPartBytes = 100 * 1024 * 1024;
type UploadState = {
  id: string;
  partBytes: number;
  received: boolean[][];
  ids: string[] | null;
};
type Replacement = { target: string; comment: string };
type Phase = (message: string) => void;
const memory = new Map<string, string>();

async function digest(blob: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()),
    ),
  )
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
}

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}

export async function retryUpload<T>(
  operation: () => Promise<T>,
  signal: AbortSignal,
  phase: Phase,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    while (navigator.onLine === false) {
      phase('Sin conexión. Esperando para continuar…');
      await delay(1000, signal);
    }
    try {
      return await operation();
    } catch (error) {
      if (signal.aborted) throw error;
      if (
        !(error instanceof ApiError) ||
        (error.status !== 0 && error.status < 500) ||
        attempt >= 4
      )
        throw error;
      phase('Reintentando; se conservan las partes confirmadas…');
      await delay(Math.min(1000 * 2 ** attempt, 10000), signal);
    }
  }
}

export async function resumableUpload(
  request: RealUpload,
  signal: AbortSignal,
  progress: (value: number) => void,
  phase: Phase = () => {},
  replacement?: Replacement,
): Promise<string[]> {
  phase('Verificando archivos para preparar la carga…');
  const files = [];
  for (const { file, title } of request.files) {
    const hashes = [];
    for (let offset = 0; offset < file.size; offset += uploadPartBytes) {
      signal.throwIfAborted();
      hashes.push(await digest(file.slice(offset, offset + uploadPartBytes)));
    }
    files.push({
      name: file.name,
      size: file.size,
      title: title.trim(),
      hashes,
    });
  }
  const metadata = {
    files,
    categoryId: request.categoryId,
    folderId: request.folderId,
    description: request.description,
    ...replacement,
  };
  // La clave local no autoriza nada: el servidor comprueba propietario y permisos en cada petición.
  let owner = getToken() ?? '';
  try {
    owner = JSON.parse(
      atob(owner.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')),
    ).id;
  } catch {
    /* token validado por la API */
  }
  const key =
    'document-upload:' +
    (await digest(new Blob([JSON.stringify([owner, metadata])])));
  let id = memory.get(key);
  try {
    id = localStorage.getItem(key) || id;
  } catch {
    /* almacenamiento local no disponible */
  }
  id = request.resumeId || id;
  id ||= crypto.randomUUID();
  memory.set(key, id);
  try {
    localStorage.setItem(key, id);
  } catch {
    /* reanudación en la misma página */
  }
  const send = <T>(path: string, options: RequestInit = {}) =>
    retryUpload(
      () => apiRequest<T>(path, { ...options, signal }),
      signal,
      phase,
    );
  try {
    const state = await send<UploadState>('/cargas', {
      method: 'POST',
      body: JSON.stringify({ id, ...metadata }),
    });
    if (state.partBytes !== uploadPartBytes)
      throw new Error('El tamaño de parte cambió; actualiza la página.');
    if (state.ids) {
      memory.delete(key);
      try {
        localStorage.removeItem(key);
      } catch {
        /* sin almacenamiento */
      }
      progress(100);
      return state.ids;
    }
    const total = request.files.reduce((sum, item) => sum + item.file.size, 0);
    let confirmed = 0;
    for (const [index, { file }] of request.files.entries()) {
      for (
        let offset = 0, part = 0;
        offset < file.size;
        offset += uploadPartBytes, part++
      ) {
        const body = file.slice(offset, offset + uploadPartBytes);
        if (!state.received[index]?.[part]) {
          phase(
            `Enviando «${file.name}»: parte ${part + 1} de ${files[index].hashes.length}`,
          );
          await send(`/cargas/${id}/partes/${index}/${part}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body,
          });
        }
        confirmed += body.size;
        progress(Math.min(98, Math.floor((confirmed / total) * 98)));
      }
    }
    phase('Confirmando almacenamiento; conserva esta página abierta…');
    progress(99);
    const result = await send<{ ids: string[] }>(`/cargas/${id}/finalizar`, {
      method: 'POST',
    });
    if (!Array.isArray(result.ids) || result.ids.length !== files.length)
      throw new Error(
        'No se recibió un recibo válido. Reintenta con los mismos archivos.',
      );
    progress(100);
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      /* sin almacenamiento */
    }
    return result.ids;
  } catch (error) {
    if (error instanceof ApiError && [404, 410].includes(error.status)) {
      memory.delete(key);
      try {
        localStorage.removeItem(key);
      } catch {
        /* sin almacenamiento */
      }
    }
    if (signal.aborted)
      throw new Error(
        'Carga pausada. Vuelve a subir los mismos archivos con los mismos datos para continuar.',
      );
    throw error;
  }
}
