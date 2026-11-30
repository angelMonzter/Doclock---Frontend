// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { StorageNotice } from './StorageNotice';
import type { FilePolicy } from '@/types/repository';
afterEach(cleanup);
const GB = 1_000_000_000;
const policy: FilePolicy = { extensions: ['pdf'], maxFiles: 10, maxBytes: GB, capacityBytes: 50 * GB, growth: { nextBytes: 100 * GB, maxBytes: 150 * GB, threshold: 90, reservedBytes: 0, lastExpansion: null } };
it('mantiene oculto el aviso sin crecimiento o antes del preaviso', () => {
  const { container, rerender } = render(<StorageNotice usedBytes={GB} policy={policy} />);
  expect(container.textContent).toBe('');
  rerender(<StorageNotice usedBytes={49 * GB} policy={{ ...policy, growth: null }} />);
  expect(container.textContent).toBe('');
});
it('preaviso al 85 % expresa niveles decimales y umbral', () => {
  render(<StorageNotice usedBytes={43 * GB} policy={policy} />);
  expect(screen.getByRole('status').textContent).toContain('50 GB a 100 GB');
  expect(screen.getByRole('status').textContent).toContain('90 %');
});
it('el último nivel avisa sin prometer otra ampliación y considera reservas', () => {
  render(<StorageNotice usedBytes={134 * GB} policy={{ ...policy, capacityBytes: 150 * GB, growth: { ...policy.growth!, nextBytes: null, reservedBytes: GB } }} />);
  expect(screen.getByRole('alert').textContent).toContain('90 % de 150 GB');
  expect(screen.getByRole('alert').textContent).toContain('No hay más ampliaciones automáticas');
});
it('conserva confirmación recibida del servidor y muestra saturación al 100 %', () => {
  const expanded = { ...policy, capacityBytes: 100 * GB, growth: { ...policy.growth!, lastExpansion: { fromBytes: 50 * GB, toBytes: 100 * GB, at: '2026-11-30T00:00:00Z' } } };
  const { rerender } = render(<StorageNotice usedBytes={45 * GB} policy={expanded} />);
  expect(screen.getByRole('status').textContent).toContain('se amplió automáticamente');
  rerender(<StorageNotice usedBytes={150 * GB} policy={{ ...expanded, capacityBytes: 150 * GB, growth: { ...expanded.growth, nextBytes: null } }} />);
  expect(screen.getByRole('alert').textContent).toContain('Se alcanzó la capacidad de 150 GB');
});
