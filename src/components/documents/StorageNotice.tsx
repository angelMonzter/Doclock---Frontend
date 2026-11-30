import { Notice } from '@/components/ui/Notice';
import { formatStorageBytes } from '@/lib/format';
import type { FilePolicy } from '@/types/repository';

// Aviso del módulo documental: el servidor decide y persiste las ampliaciones.
export function StorageNotice({ usedBytes, policy }: { usedBytes: number; policy: FilePolicy }) {
  const growth = policy.growth;
  if (!growth || !policy.capacityBytes) return null;
  const occupied = usedBytes + growth.reservedBytes;
  const percentage = occupied / policy.capacityBytes * 100;
  const capacity = formatStorageBytes(policy.capacityBytes);
  if (growth.nextBytes === null && percentage >= 90) {
    return <Notice tone="error">
      {occupied >= policy.capacityBytes
        ? `Se alcanzó la capacidad de ${capacity}.`
        : `El almacenamiento está por llenarse: ${Math.floor(percentage)} % de ${capacity}.`}
      {' '}No hay más ampliaciones automáticas. Contacta al administrador para agregar capacidad.
      {growth.reservedBytes > 0 && ' El cálculo incluye cargas pendientes.'}
    </Notice>;
  }
  if (growth.nextBytes !== null && percentage >= 85) {
    return <Notice>
      El almacenamiento está por ampliarse de {capacity} a {formatStorageBytes(growth.nextBytes)} automáticamente al {growth.threshold} %.
      {growth.reservedBytes > 0 && ' El cálculo incluye cargas pendientes.'}
    </Notice>;
  }
  if (growth.lastExpansion) {
    return <Notice tone="success">
      La capacidad se amplió automáticamente de {formatStorageBytes(growth.lastExpansion.fromBytes)} a {formatStorageBytes(growth.lastExpansion.toBytes)} al alcanzar el {growth.threshold} % de ocupación, incluidas las cargas pendientes.
    </Notice>;
  }
  return null;
}
