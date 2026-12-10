export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { Gestion } from '@/types';
import GestionClient from '@/app/gestion/[colaborador_id]/GestionClient';

// Detalle de Gestión Líderes: misma pantalla que la de un referido

async function getLider(id: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT l.id, l.nombre, l.apellidos, l.cedula, l.telefono, b.nombre AS barrio_nombre,
            (SELECT COUNT(*) FROM colaboradores c WHERE c.lider_cedula = l.cedula) AS total_referidos
     FROM lideres l
     LEFT JOIN barrios b ON l.barrio_id = b.id
     WHERE l.id = ?`,
    [id]
  );
  return rows[0] ?? null;
}

async function getGestiones(liderId: string): Promise<Gestion[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, lider_id, descripcion, delegado_a,
            DATE_FORMAT(fecha_limite, '%Y-%m-%d') AS fecha_limite,
            gestionado,
            DATE_FORMAT(fecha_ejecucion, '%Y-%m-%d') AS fecha_ejecucion,
            creado_en
     FROM gestiones_lideres
     WHERE lider_id = ?
     ORDER BY fecha_limite ASC`,
    [liderId]
  );
  return rows.map(r => ({ ...r, gestionado: r.gestionado === 1 })) as Gestion[];
}

export default async function GestionLiderDetallePage({ params }: { params: { lider_id: string } }) {
  const [lider, gestiones] = await Promise.all([getLider(params.lider_id), getGestiones(params.lider_id)]);

  if (!lider) notFound();

  return (
    <GestionClient
      persona={{
        id: lider.id,
        nombre: lider.nombre,
        apellidos: lider.apellidos,
        cedula: lider.cedula,
        telefono: lider.telefono,
        barrio_nombre: lider.barrio_nombre,
        extra: { etiqueta: 'Referidos', valor: String(lider.total_referidos) },
      }}
      initialGestiones={gestiones}
      config={{
        api: '/api/gestiones-lideres',
        campoId: 'lider_id',
        persona: 'líder',
        volver: { href: '/gestion-lideres', label: 'Gestión Líderes' },
      }}
    />
  );
}
