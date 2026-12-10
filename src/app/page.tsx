export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { getDashboard, Dashboard, EstadoGestiones, GestionProxima } from '@/lib/dashboard';
import {
  COLOR, pct, Tarjeta, SinDatos, Kpi, ListaBarras, BarraSegmentada, ColumnasSemana,
} from '@/components/dashboard/Piezas';

export default async function DashboardPage() {
  let d: Dashboard | null = null;
  try {
    d = await getDashboard();
  } catch (error) {
    console.error(error);
  }

  const ahora = new Date().toLocaleString('es-CO', {
    timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Resumen general de la campaña</p>
        </div>
        <p className="text-xs text-slate-400">Actualizado: {ahora}</p>
      </div>

      {!d ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          No se pudo conectar a la base de datos.
        </div>
      ) : (
        <Tablero d={d} />
      )}
    </div>
  );
}

function Tablero({ d }: { d: Dashboard }) {
  const gl = d.gestionesLideres, gr = d.gestionesReferidos;
  const totalGestiones = gl.total + gr.total;
  const realizadas = gl.realizadas + gr.realizadas;
  const abiertas = gl.pendientes + gl.vencidas + gr.pendientes + gr.vencidas;
  const vencidas = gl.vencidas + gr.vencidas;
  const promedio = d.lideres > 0 ? (d.referidos / d.lideres).toLocaleString('es-CO', { maximumFractionDigits: 1 }) : '0';

  return (
    <div className="space-y-5">
      {/* 1. Indicadores principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi
          label="Líderes" value={d.lideres.toLocaleString('es-CO')} href="/lideres"
          detalle={<><strong className="text-slate-700">{d.lideresConAcceso}</strong> con acceso al portal ({pct(d.lideresConAcceso, d.lideres)}%)</>}
        />
        <Kpi
          label="Referidos" value={d.referidos.toLocaleString('es-CO')} href="/colaboradores"
          detalle={<><strong className="text-slate-700">{promedio}</strong> en promedio por líder</>}
        />
        <Kpi
          label="Gestiones abiertas" value={abiertas} href="/gestion-lideres"
          detalle={vencidas > 0
            ? <span className="text-red-700 font-medium">⚠ {vencidas} vencida{vencidas === 1 ? '' : 's'}</span>
            : <span>Ninguna vencida</span>}
        />
        <Kpi
          label="Cumplimiento" value={totalGestiones > 0 ? `${pct(realizadas, totalGestiones)}%` : '—'} href="/gestion"
          avance={pct(realizadas, totalGestiones)}
          detalle={totalGestiones > 0 ? `${realizadas} de ${totalGestiones} gestiones realizadas` : 'Aún no hay gestiones registradas'}
        />
      </div>

      {/* 2. Gestiones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Tarjeta titulo="Gestiones" subtitulo="Estado de los favores por tipo" className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <PanelGestion titulo="Gestión Líderes" href="/gestion-lideres" e={gl} />
            <PanelGestion titulo="Gestión Referidos" href="/gestion" e={gr} />
          </div>
        </Tarjeta>
        <Tarjeta titulo="Próximas a vencer" subtitulo="Pendientes más cercanas, de ambos tipos">
          <Proximas items={d.proximas} />
        </Tarjeta>
      </div>

      {/* 3 y 4. Líderes y comunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Tarjeta titulo="Líderes con más referidos" subtitulo="Top 10" accion={{ href: '/lideres', label: 'Ver líderes' }}>
          <ListaBarras filas={d.topLideres} vacio="Aún no hay referidos asignados a líderes" />
        </Tarjeta>
        <Tarjeta titulo="Referidos por comuna" subtitulo={`Sobre ${d.referidos.toLocaleString('es-CO')} referidos`} accion={{ href: '/colaboradores', label: 'Ver referidos' }}>
          <ListaBarras filas={d.porComuna} total={d.referidos} vacio="Aún no hay referidos" />
        </Tarjeta>
      </div>

      {/* 5 y 6. Tendencia y perfil */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Tarjeta titulo="Nuevos referidos por semana" subtitulo="Últimas 12 semanas, por fecha de registro" className="lg:col-span-2">
          <ColumnasSemana semanas={d.semanas} />
        </Tarjeta>
        <Tarjeta titulo="Perfil" subtitulo="Sexo y habilidades">
          <div className="space-y-5">
            <BarraSegmentada etiqueta="Referidos" partes={partesSexo(d.sexoReferidos)} />
            <BarraSegmentada etiqueta="Líderes" partes={partesSexo(d.sexoLideres)} />
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Habilidades de los referidos</p>
              <ListaBarras filas={d.habilidades} total={d.referidos} vacio="Sin habilidades registradas" />
            </div>
          </div>
        </Tarjeta>
      </div>

      {/* 7. Datos completos de líderes */}
      <Tarjeta
        titulo="Datos completos de líderes"
        subtitulo={`Cuántos de los ${d.lideres} líderes tienen cada dato`}
        accion={{ href: '/lideres', label: 'Completar datos' }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8">
          {[0, 1, 2].map((col) => (
            <ListaBarras
              key={col}
              filas={d.completitud.slice(col * 2, col * 2 + 2)}
              total={d.lideres}
              vacio=""
            />
          ))}
        </div>
      </Tarjeta>
    </div>
  );
}

function partesSexo(s: { M: number; F: number; otro: number }) {
  const partes = [
    { label: 'Hombres', value: s.M, color: COLOR.hombre },
    { label: 'Mujeres', value: s.F, color: COLOR.mujer },
  ];
  if (s.otro > 0) partes.push({ label: 'Sin dato', value: s.otro, color: '#c2c2c2' });
  return partes;
}

function PanelGestion({ titulo, href, e }: { titulo: string; href: string; e: EstadoGestiones }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-3">
        <Link href={href} className="text-sm font-semibold text-slate-800 hover:text-blue-700">{titulo} →</Link>
        <span className="text-xs text-slate-500 tabular-nums">{e.total} en total</span>
      </div>
      {e.total === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 py-5 text-center">
          <p className="text-sm text-slate-400">Aún no hay gestiones</p>
          <Link href={href} className="text-xs font-medium text-blue-700 hover:underline">Registrar la primera</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <Cifra label="Pendientes" value={e.pendientes} color={COLOR.pendiente} icono="◷" />
            <Cifra label="Vencidas" value={e.vencidas} color={COLOR.vencida} icono="⚠" />
            <Cifra label="Realizadas" value={e.realizadas} color={COLOR.realizada} icono="✓" />
          </div>
          <BarraSegmentada partes={[
            { label: 'Realizadas', value: e.realizadas, color: COLOR.realizada },
            { label: 'Pendientes', value: e.pendientes, color: COLOR.pendiente },
            { label: 'Vencidas', value: e.vencidas, color: COLOR.vencida },
          ]} />
        </>
      )}
    </div>
  );
}

function Cifra({ label, value, color, icono }: { label: string; value: number; color: string; icono: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
      <p className="text-2xl font-bold text-slate-900 tabular-nums leading-none">{value}</p>
      <p className="text-xs text-slate-600 mt-1.5 flex items-center gap-1">
        <span style={{ color }} aria-hidden>{icono}</span>{label}
      </p>
    </div>
  );
}

function Proximas({ items }: { items: GestionProxima[] }) {
  if (items.length === 0) return <SinDatos texto="No hay gestiones pendientes" />;
  return (
    <ul className="divide-y divide-slate-100 -my-2">
      {items.map((g, i) => {
        const href = g.tipo === 'lider' ? `/gestion-lideres/${g.persona_id}` : `/gestion/${g.persona_id}`;
        const vencida = g.dias < 0;
        const cuando = vencida ? `Vencida hace ${-g.dias} d` : g.dias === 0 ? 'Vence hoy' : `En ${g.dias} d`;
        return (
          <li key={i} className="py-2.5">
            <Link href={href} className="block group">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-800 truncate group-hover:text-blue-700">{g.nombre}</span>
                <span className={`text-xs font-medium whitespace-nowrap ${vencida ? 'text-red-700' : g.dias <= 2 ? 'text-amber-700' : 'text-slate-500'}`}>
                  {vencida && <span aria-hidden>⚠ </span>}{cuando}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] uppercase tracking-wide font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">
                  {g.tipo === 'lider' ? 'Líder' : 'Referido'}
                </span>
                <span className="text-xs text-slate-500 truncate">{g.descripcion}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
