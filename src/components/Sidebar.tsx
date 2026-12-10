'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem { href: string; label: string; icon: string }

const navItems: NavItem[] = [
  { href: '/',               label: 'Dashboard',     icon: '⊞' },
  { href: '/lideres',        label: 'Líderes',        icon: '★' },
  { href: '/colaboradores',  label: 'Colaboradores',  icon: '⊹' },
  { href: '/barrios',        label: 'Barrios',        icon: '⌖' },
  { href: '/zonas',          label: 'Zonas',          icon: '◉' },
  { href: '/gestion-lideres', label: 'Gestión Líderes',   icon: '✓' },
  { href: '/gestion',        label: 'Gestión Referidos', icon: '✓' },
];

interface Props {
  onLinkClick?: () => void;
  items?: NavItem[];
  subtitulo?: string;
}

export default function Sidebar({ onLinkClick, items = navItems, subtitulo = 'Gestión de Colaboradores' }: Props) {
  const pathname = usePathname();
  // Activa la opción de ruta más larga que coincida ("/" solo en la raíz)
  const activo = items
    .filter((i) => pathname === i.href || (i.href !== '/' && pathname.startsWith(i.href + '/')))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside className="w-60 h-full bg-slate-900 flex flex-col">
      <div className="px-6 py-6 border-b border-slate-700">
        <h1 className="text-white font-bold text-lg leading-tight">Campaña</h1>
        <p className="text-slate-400 text-xs mt-1">{subtitulo}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const isActive = item.href === activo;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onLinkClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-6 py-4 border-t border-slate-700">
        <p className="text-slate-500 text-xs">v1.0.0</p>
      </div>
    </aside>
  );
}
