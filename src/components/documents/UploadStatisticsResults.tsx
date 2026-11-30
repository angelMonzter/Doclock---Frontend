import { Link } from 'react-router';
import { formatBytes } from '@/lib/format';
import type { UploadStatistics as Statistics } from '@/types/statistics';
import { UploadActivityChart } from './UploadActivityChart';

function comparison(current: number, previous: number) {
  if (!previous)
    return current ? 'Sin actividad en el período anterior' : 'Sin variación';
  const change = Math.round(((current - previous) / previous) * 100);
  return `${change > 0 ? '+' : ''}${change}% respecto al período anterior`;
}

export function UploadStatisticsResults({
  data,
  metric,
  range,
}: {
  data: Statistics;
  metric: 'uploads' | 'bytes';
  range: { from: string; to: string };
}) {
  return (
    <>
      <div className="stats-row">
        <div>
          <span>Cargas del período</span>
          <strong>{data.current.uploads}</strong>
          <small>
            {comparison(data.current.uploads, data.previous.uploads)}
          </small>
        </div>
        <div>
          <span>Volumen incorporado</span>
          <strong>{formatBytes(data.current.bytes)}</strong>
          <small>{comparison(data.current.bytes, data.previous.bytes)}</small>
        </div>
        <div>
          <span>Documentos nuevos</span>
          <strong>{data.current.uploads - data.current.versions}</strong>
          <small>{data.current.versions} versiones adicionales</small>
        </div>
      </div>
      <UploadActivityChart series={data.series} metric={metric} range={range} />
      {data.categories.length > 0 && (
        <div>
          <h3>Por categoría</h3>
          <ul className="statistics-categories">
            {data.categories.map((category) => (
              <li key={category.id}>
                <Link
                  to={
                    '/documentos?categoria=' + encodeURIComponent(category.id)
                  }
                >
                  {category.name}
                </Link>
                <span>
                  {category.uploads} cargas · {formatBytes(category.bytes)}
                </span>
              </li>
            ))}
          </ul>
          <small>
            Los enlaces abren los documentos actuales de cada categoría.
          </small>
        </div>
      )}
      <p className="muted-text">
        El volumen subido no equivale al espacio ocupado. El histórico inicial
        incluye las versiones disponibles al activar esta función; las nuevas
        cargas conservan sus estadísticas aunque se eliminen después.
      </p>
    </>
  );
}
