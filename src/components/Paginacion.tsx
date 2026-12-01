'use client';

import { useState } from 'react';

export function usePaginacion<T>(items: T[], porPaginaInicial: number) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(porPaginaInicial);

  const totalPaginas = Math.max(1, Math.ceil(items.length / porPagina));
  // Si la última página queda vacía (p. ej. al eliminar), se muestra la anterior
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = items.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  const cambiarPorPagina = (n: number) => {
    setPorPagina(n);
    setPagina(1);
  };

  return { visibles, paginaActual, totalPaginas, porPagina, setPagina, cambiarPorPagina };
}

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

export default function Paginacion({ paginaActual, totalPaginas, porPagina, setPagina, cambiarPorPagina }: {
  paginaActual: number;
  totalPaginas: number;
  porPagina: number;
  setPagina: (n: number) => void;
  cambiarPorPagina: (n: number) => void;
}) {
  const [texto, setTexto] = useState(String(porPagina));

  const handleTexto = (valor: string) => {
    const limpio = valor.replace(/\D/g, '').slice(0, 4);
    setTexto(limpio);
    const n = Number(limpio);
    if (n >= 1) cambiarPorPagina(n);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
      <label className="flex items-center gap-2">
        Registros por página:
        <input
          type="text"
          inputMode="numeric"
          value={texto}
          onChange={e => handleTexto(e.target.value)}
          onBlur={() => setTexto(String(porPagina))}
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
  );
}
