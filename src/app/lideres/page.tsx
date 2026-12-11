export const dynamic = 'force-dynamic';

import Link from 'next/link';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { Barrio, Comuna, Lider, PuestoVotacion } from '@/types';
import { getRegistrosPorPagina } from '@/lib/paginacion';
import LideresTable from './LideresTable';

async function getLideres(): Promise<Lider[]> {
  // Incluye las descripciones de ubicación para la lista y la exportación a Excel
  const [rows] = await pool.query<RowDataPacket[]>(`
    SELECT l.*,
      DATE_FORMAT(l.fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
      b.comuna_id AS initial_comuna_id, co.nombre AS comuna_nombre, b.nombre AS barrio_nombre,
      z.codigo AS zona_codigo, p.nombre AS puesto_nombre,
      (SELECT COUNT(*) FROM colaboradores c WHERE c.lider_cedula = l.cedula) AS total_colaboradores
    FROM lideres l
    LEFT JOIN barrios b ON b.id = l.barrio_id
    LEFT JOIN comunas co ON co.id = b.comuna_id
    LEFT JOIN puestos_votacion p ON p.id = l.puesto_votacion_id
    LEFT JOIN zonas z ON z.id = p.zona_id
    ORDER BY l.nombre, l.apellidos
  `);
  return rows as Lider[];
}

// Opciones de los filtros (las mismas de la lista de Referidos)
async function getCatalogos() {
  const [[comunas], [barrios], [puestos]] = await Promise.all([
    pool.query<RowDataPacket[]>('SELECT id, nombre FROM comunas ORDER BY nombre'),
    pool.query<RowDataPacket[]>('SELECT id, nombre, comuna_id FROM barrios ORDER BY nombre'),
    pool.query<RowDataPacket[]>('SELECT id, zona_id, codigo, nombre FROM puestos_votacion ORDER BY nombre'),
  ]);
  return { comunas: comunas as Comuna[], barrios: barrios as Barrio[], puestos: puestos as PuestoVotacion[] };
}

export default async function LideresPage() {
  let lideres: Lider[] = [];
  let catalogos: Awaited<ReturnType<typeof getCatalogos>> = { comunas: [], barrios: [], puestos: [] };
  let dbError = false;

  try {
    [lideres, catalogos] = await Promise.all([getLideres(), getCatalogos()]);
  } catch {
    dbError = true;
  }

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Líderes</h1>
          <p className="text-slate-500 text-sm mt-1">{lideres.length} líderes registrados</p>
        </div>
        <Link
          href="/lideres/nuevo"
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          + Nuevo Líder
        </Link>
      </div>

      {dbError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm mb-6">
          Error de conexión a la base de datos.
        </div>
      )}

      {lideres.length === 0 && !dbError ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg mb-2">No hay líderes registrados aún</p>
          <Link href="/lideres/nuevo" className="text-blue-600 hover:underline text-sm">
            Crear el primer líder
          </Link>
        </div>
      ) : (
        <LideresTable lideres={lideres} {...catalogos} porPaginaInicial={getRegistrosPorPagina()} />
      )}
    </div>
  );
}
