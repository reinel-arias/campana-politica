export const dynamic = 'force-dynamic';

import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { GestionResumen } from '@/types';
import GestionPageClient, { PersonaBuscable } from '@/app/gestion/GestionPageClient';

// Gestión Líderes: misma pantalla que Gestión Referidos, sobre gestiones_lideres

async function getResumen(): Promise<GestionResumen[]> {
  const [rows] = await pool.query<RowDataPacket[]>(`
    SELECT
      l.id AS persona_id, l.nombre, l.apellidos, l.cedula,
      b.nombre AS barrio_nombre,
      COUNT(*) AS total,
      SUM(CASE WHEN g.gestionado = 0 THEN 1 ELSE 0 END) AS pendientes,
      SUM(CASE WHEN g.gestionado = 0 AND g.fecha_limite < CURDATE() THEN 1 ELSE 0 END) AS vencidas,
      MIN(CASE WHEN g.gestionado = 0 THEN DATE_FORMAT(g.fecha_limite, '%Y-%m-%d') END) AS proxima_fecha
    FROM gestiones_lideres g
    JOIN lideres l ON g.lider_id = l.id
    LEFT JOIN barrios b ON l.barrio_id = b.id
    GROUP BY l.id, l.nombre, l.apellidos, l.cedula, b.nombre
    ORDER BY MIN(CASE WHEN g.gestionado = 0 THEN g.fecha_limite END) IS NULL,
             MIN(CASE WHEN g.gestionado = 0 THEN g.fecha_limite END) ASC
  `);
  return rows as GestionResumen[];
}

async function getLideres(): Promise<PersonaBuscable[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, nombre, apellidos, cedula FROM lideres ORDER BY apellidos, nombre`
  );
  return rows as PersonaBuscable[];
}

export default async function GestionLideresPage() {
  const [resumen, lideres] = await Promise.all([getResumen(), getLideres()]);

  const totalPendientes = resumen.reduce((s, r) => s + Number(r.pendientes), 0);
  const totalVencidas = resumen.reduce((s, r) => s + Number(r.vencidas), 0);

  return (
    <GestionPageClient
      resumen={resumen}
      personas={lideres}
      totalPendientes={totalPendientes}
      totalVencidas={totalVencidas}
      textos={{ titulo: 'Gestión Líderes', persona: 'líder', columna: 'Líder', ruta: '/gestion-lideres' }}
    />
  );
}
