import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

// Gestión Líderes: igual que /api/gestiones (referidos), sobre la tabla gestiones_lideres

export async function GET(req: NextRequest) {
  try {
    const liderId = new URL(req.url).searchParams.get('lider_id');

    if (liderId) {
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
      return NextResponse.json(rows.map(r => ({ ...r, gestionado: r.gestionado === 1 })));
    }

    // Resumen agregado por líder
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
      ORDER BY pendientes DESC, proxima_fecha ASC
    `);
    return NextResponse.json(rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al obtener gestiones' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { lider_id, descripcion, delegado_a, fecha_limite } = await req.json();
    const liderId = Number(lider_id);
    const desc = typeof descripcion === 'string' ? descripcion.trim().slice(0, 255) : '';
    const delegado = typeof delegado_a === 'string' ? delegado_a.trim().slice(0, 100) : '';

    if (!Number.isInteger(liderId) || liderId <= 0 || !desc || typeof fecha_limite !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_limite)) {
      return NextResponse.json({ error: 'lider_id, descripcion y fecha_limite son requeridos' }, { status: 400 });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO gestiones_lideres (lider_id, descripcion, delegado_a, fecha_limite) VALUES (?, ?, ?, ?)`,
      [liderId, desc, delegado || null, fecha_limite]
    );

    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_NO_REFERENCED_ROW_2') {
      return NextResponse.json({ error: 'El líder no existe' }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Error al crear gestión' }, { status: 500 });
  }
}
