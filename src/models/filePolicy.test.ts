import { expect, it } from 'vitest';
import { validateFile } from './documents';
import type { FilePolicy } from '@/types/repository';

const policy: FilePolicy = {
  formatMode: 'exclusiones',
  excludedExtensions: ['html', 'js', 'exe', 'ps1'],
  extensions: [],
  maxBytes: 3_000_000_000,
  maxFiles: 10,
  capacityBytes: 50_000_000_000,
};

it.each(['ZIP', 'ai', 'psd', 'rar', '7z', 'svg', 'xml', 'nuevo'])(
  'permite %s sin entradas en el catálogo',
  (extension) => {
    expect(
      validateFile({ name: `archivo.${extension}`, size: 100 }, policy),
    ).toBeNull();
  },
);

it.each(['codigo.JS', 'instalador.exe.pdf', 'pagina.html. ', 'script.ps1'])(
  'rechaza %s antes de enviarlo',
  (name) => {
    expect(validateFile({ name, size: 100 }, policy)).toMatch(/código/);
  },
);

it('conserva límites y admite archivos sin extensión', () => {
  expect(validateFile({ name: 'README', size: 100 }, policy)).toBeNull();
  expect(validateFile({ name: 'a.zip', size: 0 }, policy)).toMatch(/vacío/);
  expect(validateFile({ name: 'a.zip', size: 3_000_000_001 }, policy)).toMatch(
    /límite/,
  );
  expect(
    validateFile(
      { name: 'a.zip', size: 100 },
      { ...policy, formatMode: undefined },
    ),
  ).toMatch(/Formato no permitido/);
});
