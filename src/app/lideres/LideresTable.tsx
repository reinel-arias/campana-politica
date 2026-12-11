'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Barrio, Comuna, Lider, PuestoVotacion } from '@/types';
import Paginacion, { usePaginacion } from '@/components/Paginacion';
import SearchableSelect from '@/components/SearchableSelect';

// Edad cumplida hoy, a partir de año, mes y día
function edad(a: number, m: number, d: number) {
  const hoy = new Date();
  const cumplio = hoy.getMonth() + 1 > m || (hoy.getMonth() + 1 === m && hoy.getDate() >= d);
  return hoy.getFullYear() - a - (cumplio ? 0 : 1);
}

export default function LideresTable({ lideres, comunas, barrios, puestos, porPaginaInicial }: {
  lideres: Lider[]; comunas: Comuna[]; barrios: Barrio[]; puestos: PuestoVotacion[]; porPaginaInicial: number;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [comunaId, setComunaId] = useState('');
  const [barrioId, setBarrioId] = useState('');
  const [puestoId, setPuestoId] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const q = query.trim().toLowerCase();

  const filtrados = lideres.filter(l =>
    (!q || `${l.nombre} ${l.apellidos}`.toLowerCase().includes(q) || l.cedula.toLowerCase().includes(q)) &&
    (!comunaId || String(l.initial_comuna_id ?? '') === comunaId) &&
    (!barrioId || String(l.barrio_id ?? '') === barrioId) &&
    (!puestoId || String(l.puesto_votacion_id ?? '') === puestoId)
  );

  // Barrios de la comuna elegida (todos si no hay comuna)
  const barriosDeFiltro = comunaId ? barrios.filter(b => String(b.comuna_id) === comunaId) : barrios;
  // Cada filtro nuevo vuelve a la página 1; al cambiar la comuna se limpia el barrio
  const filtrar = (set: (v: string) => void) => (v: string) => { set(v); paginacion.setPagina(1); };
  const filtrarComuna = (v: string) => { setComunaId(v); setBarrioId(''); paginacion.setPagina(1); };

  const { visibles, ...paginacion } = usePaginacion(filtrados, porPaginaInicial);

  const allFilteredSelected = filtrados.length > 0 && filtrados.every(l => selected.has(l.id));

  const toggleSelect = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelected(prev => {
        const next = new Set(prev);
        filtrados.forEach(l => next.delete(l.id));
        return next;
      });
    } else {
      setSelected(prev => {
        const next = new Set(prev);
        filtrados.forEach(l => next.add(l.id));
        return next;
      });
    }
  };

  const handleEmail = () => {
    const ids = Array.from(selected).join(',');
    router.push(`/lideres/email?ids=${ids}`);
  };

  // Exporta lo filtrado (todas las páginas). La clave no se exporta.
  const handleExportar = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Líderes');

    ws.columns = [
      { header: 'Cédula',           key: 'cedula',    width: 15 },
      { header: 'Nombres',          key: 'nombre',    width: 20 },
      { header: 'Apellidos',        key: 'apellidos', width: 22 },
      { header: 'Sexo',             key: 'sexo',      width: 11 },
      { header: 'Fecha Nacimiento', key: 'fecha',     width: 17 },
      { header: 'Edad',             key: 'edad',      width: 7 },
      { header: 'Teléfono',         key: 'telefono',  width: 14 },
      { header: 'Email',            key: 'email',     width: 28 },
      { header: 'Dirección',        key: 'direccion', width: 30 },
      { header: 'Comuna',           key: 'comuna',    width: 20 },
      { header: 'Barrio',           key: 'barrio',    width: 24 },
      { header: 'Zona',             key: 'zona',      width: 9 },
      { header: 'Puesto Votación',  key: 'puesto',    width: 32 },
      { header: 'Usuario portal',   key: 'usuario',   width: 18 },
      { header: 'Colaboradores',    key: 'total',     width: 14 },
    ];

    filtrados.forEach((l) => {
      // fecha_nacimiento llega como texto AAAA-MM-DD
      const [a, m, d] = (l.fecha_nacimiento ?? '').split('-');
      ws.addRow({
        cedula:    l.cedula,
        nombre:    l.nombre,
        apellidos: l.apellidos,
        sexo:      l.sexo === 'M' ? 'Masculino' : l.sexo === 'F' ? 'Femenino' : '',
        fecha:     d ? `${d}/${m}/${a}` : '',
        edad:      d ? edad(Number(a), Number(m), Number(d)) : '',
        telefono:  l.telefono ?? '',
        email:     l.email ?? '',
        direccion: l.direccion ?? '',
        comuna:    l.comuna_nombre ?? '',
        barrio:    l.barrio_nombre ?? '',
        zona:      l.zona_codigo ? `Zona ${l.zona_codigo}` : '',
        puesto:    l.puesto_nombre ?? '',
        usuario:   l.usuario ?? '',
        total:     Number(l.total_colaboradores ?? 0),
      });
    });
    ws.getRow(1).font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `lideres_${new Date().toISOString().split('T')[0]}.xlsx`;
    enlace.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (e: React.MouseEvent, lider: Lider) => {
    e.stopPropagation();
    if (!confirm(`¿Eliminar al líder "${lider.nombre} ${lider.apellidos}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(lider.id);
    try {
      const res = await fetch(`/api/lideres/${lider.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) { alert(data.error || 'No se pudo eliminar el líder'); return; }
      router.refresh();
    } catch {
      alert('Error al eliminar líder');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={query}
          onChange={e => { setQuery(e.target.value); paginacion.setPagina(1); }}
          placeholder="Buscar por nombre o cédula..."
          className="w-full max-w-xs border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleExportar}
          disabled={filtrados.length === 0}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 text-white text-xs font-medium rounded-lg hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Exportar Excel
        </button>
        {selected.size > 0 && (
          <button
            onClick={handleEmail}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Email ({selected.size})
          </button>
        )}
      </div>
      <div className="flex items-center gap-x-5 gap-y-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">Comuna</label>
          <SearchableSelect items={comunas} value={comunaId} onChange={filtrarComuna} placeholder="Todas las comunas..." minWidth="170px" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">Barrio</label>
          <SearchableSelect items={barriosDeFiltro} value={barrioId} onChange={filtrar(setBarrioId)} placeholder="Todos los barrios..." minWidth="180px" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">Puesto</label>
          <SearchableSelect items={puestos} value={puestoId} onChange={filtrar(setPuestoId)} placeholder="Todos los puestos..." minWidth="220px" />
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="px-3 py-3 w-px text-left">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                  title="Seleccionar todos"
                />
              </th>
              <th className="text-left px-5 py-3 text-slate-600 font-semibold">Cédula</th>
              <th className="text-left px-5 py-3 text-slate-600 font-semibold">Nombre</th>
              <th className="text-left px-5 py-3 text-slate-600 font-semibold hidden sm:table-cell">Teléfono</th>
              <th className="text-center px-5 py-3 text-slate-600 font-semibold">Colaboradores</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibles.map((lider) => (
              <tr
                key={lider.id}
                onClick={() => router.push(`/lideres/${lider.id}`)}
                className={`cursor-pointer transition-colors ${selected.has(lider.id) ? 'bg-blue-50' : 'hover:bg-blue-50'}`}
              >
                <td className="px-3 py-3.5" onClick={e => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selected.has(lider.id)}
                    onChange={() => toggleSelect(lider.id)}
                    className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                  />
                </td>
                <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{lider.cedula}</td>
                <td className="px-5 py-3.5">
                  <p className={`font-medium ${lider.sexo === 'F' ? 'text-purple-700' : 'text-blue-700'}`}>
                    {lider.nombre} {lider.apellidos}
                  </p>
                  {lider.direccion && <p className="text-xs text-slate-400 mt-0.5">{lider.direccion}</p>}
                </td>
                <td className="px-5 py-3.5 text-slate-500 hidden sm:table-cell">{lider.telefono}</td>
                <td className="px-5 py-3.5 text-center">
                  <Link
                    href={`/colaboradores?lider_cedula=${lider.cedula}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-700 text-xs font-bold rounded-full hover:bg-blue-200 transition-colors"
                  >
                    {lider.total_colaboradores ?? 0}
                  </Link>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={(e) => handleDelete(e, lider)}
                    disabled={deleting === lider.id}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md disabled:opacity-50 transition-colors"
                    title="Eliminar"
                  >
                    {deleting === lider.id
                      ? <span className="text-xs">...</span>
                      : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )
                    }
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginacion {...paginacion} />
    </div>
  );
}
