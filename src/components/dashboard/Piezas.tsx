import Link from 'next/link';
import { Fila } from '@/lib/dashboard';

// Piezas del Dashboard. Colores validados con el script de la guía de visualización:
// - SERIE: magnitud (una sola tinta azul)
// - HOMBRE/MUJER: par azul oscuro / morado claro (pasa daltonismo; el morado tiene poco
//   contraste, por eso siempre va con su cifra escrita al lado)
// - ESTADO: verde/ámbar/rojo solo para el estado de las gestiones, siempre con su nombre
export const COLOR = {
  serie: '#257de0',
  hombre: '#1757ac',
  mujer: '#c084fc',
  realizada: '#0aac23',
  pendiente: '#fbb315',
  vencida: '#dc3c3d',
};

export const pct = (v: number, total: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
const miles = (v: number) => v.toLocaleString('es-CO');

// ── Tarjeta contenedora ─────────────────────────────────────────────────────
export function Tarjeta({ titulo, subtitulo, accion, children, className = '' }: {
  titulo: string; subtitulo?: string; accion?: { href: string; label: string };
  children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`bg-white rounded-xl border border-slate-200 p-5 flex flex-col ${className}`}>
      <header className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
          {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
        </div>
        {accion && (
          <Link href={accion.href} className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap">
            {accion.label} →
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

export function SinDatos({ texto }: { texto: string }) {
  return <p className="text-sm text-slate-400 py-6 text-center">{texto}</p>;
}

// ── Indicador principal ─────────────────────────────────────────────────────
export function Kpi({ label, value, detalle, href, avance }: {
  label: string; value: string | number; detalle: React.ReactNode; href: string;
  avance?: number;   // 0–100: barra de avance (ej. cumplimiento)
}) {
  return (
    <Link href={href} className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-sm transition">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-4xl font-bold text-slate-900 mt-2 leading-none">{value}</p>
      {avance !== undefined && (
        <div className="mt-3 h-2 rounded bg-slate-100 overflow-hidden" role="img" aria-label={`${avance}%`}>
          <div className="h-full rounded" style={{ width: `${avance}%`, background: COLOR.serie }} />
        </div>
      )}
      <p className="text-xs text-slate-500 mt-3">{detalle}</p>
    </Link>
  );
}

// ── Lista de barras (magnitud, de mayor a menor; cifra escrita en cada fila) ─
export function ListaBarras({ filas, total, vacio }: {
  filas: Fila[];
  total?: number;   // si se da, muestra también el % de ese total y la barra se mide contra él
  vacio: string;
}) {
  // Con un total de referencia, el 0 también informa (ej. "0% con barrio"); sin él, todo en 0 = sin datos
  if (filas.length === 0 || (total === undefined && filas.every((f) => f.value === 0))) return <SinDatos texto={vacio} />;
  const base = total ?? Math.max(...filas.map((f) => f.value));
  return (
    <ul className="space-y-3">
      {filas.map((f) => {
        const nombre = f.href
          ? <Link href={f.href} className="hover:text-blue-700 hover:underline">{f.label}</Link>
          : f.label;
        const titulo = `${f.label}: ${miles(f.value)}${total !== undefined ? ` de ${miles(total)} (${pct(f.value, total)}%)` : ''}`;
        return (
          <li key={f.label} title={titulo}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-700 truncate">
                {nombre}
                {f.nota && <span className="text-xs text-slate-400 ml-1.5">({f.nota})</span>}
              </span>
              <span className="text-slate-900 font-semibold tabular-nums whitespace-nowrap">
                {miles(f.value)}
                {total !== undefined && <>{' '}<span className="text-slate-500 font-normal ml-1">{pct(f.value, total)}%</span></>}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded bg-slate-100">
              <div className="h-full rounded" style={{ width: `${base > 0 ? Math.max((f.value / base) * 100, f.value > 0 ? 1.5 : 0) : 0}%`, background: COLOR.serie }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ── Barra segmentada (un total partido en ≤ 4 partes, con leyenda y cifras) ──
export function BarraSegmentada({ partes, etiqueta }: {
  partes: { label: string; value: number; color: string }[];
  etiqueta?: string;
}) {
  const total = partes.reduce((s, p) => s + p.value, 0);
  const visibles = partes.filter((p) => p.value > 0);
  return (
    <div>
      {etiqueta && <p className="text-xs font-medium text-slate-500 mb-1.5">{etiqueta}</p>}
      <div className="flex h-3 gap-[2px]" role="img" aria-label={partes.map((p) => `${p.label} ${p.value}`).join(', ')}>
        {total === 0
          ? <div className="flex-1 rounded bg-slate-100" />
          : visibles.map((p) => (
            <div
              key={p.label}
              title={`${p.label}: ${miles(p.value)} (${pct(p.value, total)}%)`}
              className="h-full rounded first:rounded-l last:rounded-r"
              style={{ width: `${(p.value / total) * 100}%`, background: p.color, minWidth: 4 }}
            />
          ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {partes.map((p) => (
          <li key={p.label} className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: p.color }} aria-hidden />
            {p.label} <strong className="text-slate-900 tabular-nums">{miles(p.value)}</strong>
            {total > 0 && <span className="text-slate-400 tabular-nums">{pct(p.value, total)}%</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Columnas por semana (tendencia; detalle al pasar el mouse) ──────────────
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = (iso: string) => { const [, m, d] = iso.split('-'); return `${Number(d)} ${MESES[Number(m) - 1]}`; };

export function ColumnasSemana({ semanas }: { semanas: { inicio: string; fin: string; value: number }[] }) {
  const max = Math.max(...semanas.map((s) => s.value), 0);
  const total = semanas.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <SinDatos texto="No hay referidos nuevos en las últimas 12 semanas" />;
  // Escala del eje: un número par y redondo por encima del máximo (así la mitad es entera)
  const tope = max <= 10 ? Math.max(2, Math.ceil(max / 2) * 2) : Math.ceil(max / 10) * 10;
  const ultima = semanas[semanas.length - 1];
  return (
    <div>
      <p className="text-xs text-slate-500 mb-3">
        <strong className="text-slate-900 text-base tabular-nums">{miles(total)}</strong> en 12 semanas ·
        esta semana <strong className="text-slate-900 tabular-nums">{miles(ultima.value)}</strong>
      </p>
      <div className="flex">
        {/* Eje Y: tope, mitad y 0, alineados con sus líneas */}
        <div className="relative w-7 h-52 text-[10px] text-slate-400 tabular-nums">
          {[tope, tope / 2, 0].map((v, i) => (
            <span key={v} className="absolute right-2 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{v}</span>
          ))}
        </div>
        <div className="flex-1">
          <div className="relative h-52 border-b border-slate-300">
            <div className="absolute inset-x-0 top-0 border-t border-slate-100" />
            <div className="absolute inset-x-0 top-1/2 border-t border-slate-100" />
            <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2">
              {semanas.map((s, i) => (
                <div key={s.inicio} className="group relative flex-1 h-full flex items-end justify-center">
                  <div
                    className="w-full max-w-[28px] rounded-t group-hover:opacity-80"
                    style={{ height: `${(s.value / tope) * 100}%`, minHeight: s.value > 0 ? 2 : 0, background: COLOR.serie }}
                  />
                  {/* En los extremos el detalle se alinea hacia adentro para no salirse de la tarjeta */}
                  <div className={`pointer-events-none absolute bottom-full mb-1 hidden group-hover:block z-10 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white shadow ${
                    i < 3 ? 'left-0' : i >= semanas.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                  }`}>
                    {corta(s.inicio)} – {corta(s.fin)}: <strong>{s.value}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-1.5 sm:gap-2 mt-1.5 text-[10px] text-slate-400">
            {semanas.map((s, i) => (
              <span key={s.inicio} className="w-0 flex-1 flex justify-center whitespace-nowrap">
                {i % 3 === 2 || i === semanas.length - 1 ? corta(s.inicio) : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
