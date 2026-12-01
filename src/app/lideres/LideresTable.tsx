'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ciudad, Lider } from '@/types';

function BotonPagina({ titulo, icono, onClick, disabled }: {
  titulo: string; icono: string; onClick: () => void; disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={titulo}
      aria-label={titulo}
      className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 disabled:text-slate-300 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
    >
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d={icono} />
      </svg>
    </button>
  );
}

export default function LideresTable({ lideres, ciudades, porPaginaInicial }: {
  lideres: Lider[]; ciudades: Ciudad[]; porPaginaInicial: number;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [ciudadId, setCiudadId] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(porPaginaInicial);
  const [porPaginaTexto, setPorPaginaTexto] = useState(String(porPaginaInicial));

  const nombreCiudad = new Map(ciudades.map(c => [c.id, c.nombre]));
  const q = query.trim().toLowerCase();

  const filtrados = lideres.filter(l =>
    (!q || `${l.nombre} ${l.apellidos}`.toLowerCase().includes(q) || l.cedula.toLowerCase().includes(q)) &&
    (!ciudadId || String(l.ciudad_id ?? '') === ciudadId)
  );

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  // Si la última página queda vacía (p. ej. al eliminar), se muestra la anterior
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  const handlePorPagina = (valor: string) => {
    const texto = valor.replace(/\D/g, '').slice(0, 4);
    setPorPaginaTexto(texto);
    const n = Number(texto);
    if (n >= 1) {
      setPorPagina(n);
      setPagina(1);
    }
  };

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
          onChange={e => { setQuery(e.target.value); setPagina(1); }}
          placeholder="Buscar por nombre o cédula..."
          className="w-full max-w-xs border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={ciudadId}
          onChange={e => { setCiudadId(e.target.value); setPagina(1); }}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todas las ciudades</option>
          {ciudades.map(c => (
            <option key={c.id} value={String(c.id)}>{c.nombre}</option>
          ))}
        </select>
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
              <th className="text-left px-5 py-3 text-slate-600 font-semibold">Ciudad</th>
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
                  <p className={`font-medium ${lider.sexo === 'F' ? 'text-rose-600' : 'text-blue-700'}`}>
                    {lider.nombre} {lider.apellidos}
                  </p>
                  {lider.direccion && <p className="text-xs text-slate-400 mt-0.5">{lider.direccion}</p>}
                </td>
                <td className="px-5 py-3.5 text-slate-500 hidden sm:table-cell">{lider.telefono}</td>
                <td className="px-5 py-3.5 text-slate-500">
                  {(lider.ciudad_id && nombreCiudad.get(lider.ciudad_id)) || '—'}
                </td>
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
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <label className="flex items-center gap-2">
          Registros por página:
          <input
            type="text"
            inputMode="numeric"
            value={porPaginaTexto}
            onChange={e => handlePorPagina(e.target.value)}
            onBlur={() => setPorPaginaTexto(String(porPagina))}
            className="w-16 border border-slate-300 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>
        <div className="flex items-center gap-1">
          <BotonPagina titulo="Primera" icono="M12 5v14L2 12zM22 5v14L12 12z" onClick={() => setPagina(1)} disabled={paginaActual === 1} />
          <BotonPagina titulo="Anterior" icono="M17 5v14L7 12z" onClick={() => setPagina(paginaActual - 1)} disabled={paginaActual === 1} />
          <span className="px-2 whitespace-nowrap">Página {paginaActual} de {totalPaginas}</span>
          <BotonPagina titulo="Siguiente" icono="M7 5v14l10-7z" onClick={() => setPagina(paginaActual + 1)} disabled={paginaActual === totalPaginas} />
          <BotonPagina titulo="Última" icono="M2 5v14l10-7zM12 5v14l10-7z" onClick={() => setPagina(totalPaginas)} disabled={paginaActual === totalPaginas} />
        </div>
      </div>
    </div>
  );
}
