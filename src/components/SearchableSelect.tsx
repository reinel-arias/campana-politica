'use client';

import { useState, useRef, useEffect } from 'react';

// Lista desplegable con búsqueda (filtros de Referidos y Líderes)
export default function SearchableSelect({ items, value, onChange, placeholder = 'Todos...', minWidth = '180px' }: {
  items: { id: number | string; nombre: string }[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  minWidth?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = items.find((p) => p.id.toString() === value);
  const displayValue = open ? query : (selected?.nombre ?? '');

  const filtered = query.trim()
    ? items.filter((p) => p.nombre.toLowerCase().includes(query.toLowerCase()))
    : items;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative" style={{ minWidth }}>
      <input
        value={displayValue}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); if (!e.target.value) onChange(''); }}
        onFocus={() => { setOpen(true); setQuery(selected?.nombre ?? ''); }}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white pr-6"
      />
      {value && !open && (
        <button
          onClick={() => { onChange(''); setQuery(''); }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg leading-none"
        >×</button>
      )}
      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg">
          <div
            onMouseDown={() => { onChange(''); setOpen(false); setQuery(''); }}
            className="px-3 py-2 text-sm text-slate-400 hover:bg-slate-50 cursor-pointer"
          >Todos</div>
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-slate-400">Sin resultados</div>
          ) : filtered.map((p) => (
            <div
              key={p.id}
              onMouseDown={() => { onChange(p.id.toString()); setOpen(false); setQuery(''); }}
              className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 ${p.id.toString() === value ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-700'}`}
            >{p.nombre}</div>
          ))}
        </div>
      )}
    </div>
  );
}
