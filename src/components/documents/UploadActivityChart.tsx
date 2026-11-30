import { useState } from 'react';

import { formatBytes } from '@/lib/format';

import type { UploadDay } from '@/types/statistics';

export function UploadActivityChart({
  series,

  metric,

  range,
}: {
  series: UploadDay[];

  metric: 'uploads' | 'bytes';

  range: { from: string; to: string };
}) {
  const [selected, setSelected] = useState<UploadDay | null>(null);

  const maximum = Math.max(1, ...series.map((day) => day[metric]));

  const unit = maximum >= 1024 ** 3 ? 'GB' : 'MB';

  const divisor = unit === 'GB' ? 1024 ** 3 : 1024 ** 2;

  const top =
    metric === 'bytes'
      ? Math.max(divisor, (Math.ceil((maximum / divisor) * 4) / 4) * divisor)
      : maximum;

  const label = (value: number) =>
    metric === 'bytes'
      ? `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value / divisor)} ${unit}`
      : String(value);

  const points = series.map((day, i) => ({
    day,
    x: series.length === 1 ? 460 : 80 + (i / (series.length - 1)) * 760,

    y: 220 - (day[metric] / top) * 190,
  }));

  const line = points
    .map((point, i) => `${i ? 'L' : 'M'} ${point.x} ${point.y}`)
    .join(' ');

  return (
    <>
      {!series.some((day) => day.uploads) ? (
        <p role="status">No hubo cargas en este período.</p>
      ) : (
        <>
          <p className="muted-text">
            {metric === 'bytes' ? 'Volumen subido' : 'Cargas'} por día ·
            Selecciona un punto para consultar su detalle.
          </p>

          <div
            className="statistics-chart"
            role="group"
            aria-label="Cargas por día"
          >
            <svg
              viewBox="0 0 880 270"
              className="statistics-area"
              aria-label={
                metric === 'bytes'
                  ? `Volumen subido en ${unit}`
                  : 'Cantidad de cargas'
              }
            >
              {[0, 1, 2, 3, 4].map((step) => (
                <g key={step}>
                  <line
                    x1="80"
                    x2="840"
                    y1={220 - step * 47.5}
                    y2={220 - step * 47.5}
                    className="statistics-grid"
                  />

                  <text x="68" y={224 - step * 47.5} textAnchor="end">
                    {label((top * step) / 4)}
                  </text>
                </g>
              ))}

              {points.length > 1 && (
                <path
                  d={`${line} L 840 220 L 80 220 Z`}
                  className="statistics-area-fill"
                />
              )}

              <path d={line} className="statistics-line" />

              {points.map(({ day, x, y }, i) => (
                <g key={day.day}>
                  <circle
                    cx={x}
                    cy={y}
                    r={selected?.day === day.day ? 6 : 4}

                    className="statistics-point"
                    tabIndex={0}
                    role="button"

                    aria-pressed={selected?.day === day.day}

                    aria-label={`${day.day}: ${day.uploads} cargas, ${formatBytes(day.bytes)}`}

                    onClick={() => setSelected(day)}
                    onFocus={() => setSelected(day)}

                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelected(day);
                      }
                    }}
                  >
                    <title>
                      {day.day}: {label(day[metric])}
                    </title>
                  </circle>

                  {(i === 0 ||
                    i === points.length - 1 ||
                    i % Math.ceil(points.length / 6) === 0) && (
                    <text x={x} y="250" textAnchor="middle">
                      {day.day.slice(5)}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>

          <p role="status">
            {selected
              ? `${selected.day}: ${selected.uploads} cargas · ${formatBytes(selected.bytes)}`
              : `${range.from} — ${range.to}`}
          </p>
        </>
      )}

      <details>
        <summary>Ver datos por día</summary>

        <div className="statistics-table">
          <table>
            <caption>Cargas diarias en UTC</caption>

            <thead>
              <tr>
                <th>Fecha</th>

                <th>Cargas</th>

                <th>Volumen</th>
              </tr>
            </thead>

            <tbody>
              {series.map((day) => (
                <tr key={day.day}>
                  <td>{day.day}</td>

                  <td>{day.uploads}</td>

                  <td>{formatBytes(day.bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
