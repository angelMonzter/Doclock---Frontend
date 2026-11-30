import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { statisticsService } from '@/services/documents/statisticsService';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/Notice';
import { UploadStatisticsResults } from './UploadStatisticsResults';
import './upload-statistics.css';

function lastDays(days: number) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

function currentMonth() {
  const range = lastDays(1);
  return { from: range.to.slice(0, 8) + '01', to: range.to };
}

export function UploadStatistics() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('month');
  const [draft, setDraft] = useState(() => currentMonth());
  const [range, setRange] = useState(draft);
  const [metric, setMetric] = useState<'uploads' | 'bytes'>('bytes');
  const [validation, setValidation] = useState('');
  const query = useQuery({
    queryKey: ['uploadStatistics', user?.id, user?.permissions, range],
    queryFn: ({ signal }) =>
      statisticsService.get(range.from, range.to, signal),
    enabled: Boolean(user?.permissions.puede_ver_archivos),
    retry: false,
  });
  if (!user?.permissions.puede_ver_archivos) return null;
  const data = query.data;
  return (
    <section
      className="panel upload-statistics"
      aria-labelledby="upload-statistics-title"
    >
      <div className="section-heading">
        <div>
          <h2 id="upload-statistics-title">Actividad de cargas</h2>
          <p>Archivos nuevos y versiones incorporadas. Fechas en UTC.</p>
        </div>
      </div>
      <form
        className="statistics-filters"
        onSubmit={(event) => {
          event.preventDefault();
          const duration = Date.parse(draft.to) - Date.parse(draft.from);
          if (
            !Number.isFinite(duration) ||
            duration < 0 ||
            duration >= 366 * 86400000
          ) {
            setValidation('Selecciona un período de 1 a 366 días.');
            return;
          }
          setValidation('');
          setRange(draft);
        }}
      >
        <SelectField
          label="Período"
          value={period}
          onChange={(event) => {
            const value = event.target.value;
            setPeriod(value);
            setValidation('');
            if (value !== 'custom') {
              const next =
                value === 'month' ? currentMonth() : lastDays(Number(value));
              setDraft(next);
              setRange(next);
            }
          }}
        >
          <option value="1">Hoy</option>
          <option value="7">Últimos 7 días</option>
          <option value="month">Mes actual</option>
          <option value="custom">Personalizado</option>
        </SelectField>
        {period === 'custom' && (
          <>
            <TextField
              type="date"
              label="Desde"
              required
              value={draft.from}
              onChange={(event) =>
                setDraft({ ...draft, from: event.target.value })
              }
            />
            <TextField
              type="date"
              label="Hasta"
              required
              value={draft.to}
              onChange={(event) =>
                setDraft({ ...draft, to: event.target.value })
              }
            />
            <Button type="submit">Aplicar</Button>
          </>
        )}
        <SelectField
          label="Mostrar en gráfica"
          value={metric}
          onChange={(event) =>
            setMetric(event.target.value as 'uploads' | 'bytes')
          }
        >
          <option value="uploads">Cantidad de cargas</option>
          <option value="bytes">Volumen subido</option>
        </SelectField>
      </form>
      {validation && <Notice tone="error">{validation}</Notice>}
      {query.isFetching && <p role="status">Actualizando estadísticas…</p>}
      {query.error && (
        <Notice tone="error">
          {query.error.message}{' '}
          <Button variant="secondary" onClick={() => query.refetch()}>
            Reintentar
          </Button>
        </Notice>
      )}
      {data && !query.error && (
        <UploadStatisticsResults
          key={range.from + range.to}
          data={data}
          range={range}
          metric={metric}
        />
      )}
    </section>
  );
}
