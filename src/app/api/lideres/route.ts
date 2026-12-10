import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { LIDER_EXTRA_CAMPOS, liderExtraValores, esReferenciaInvalida } from '@/lib/liderExtra';

export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT l.*, COUNT(c.id) AS total_colaboradores
      FROM lideres l
      LEFT JOIN colaboradores c ON c.lider_cedula = l.cedula
      GROUP BY l.id
      ORDER BY l.apellidos, l.nombre
    `);
    return NextResponse.json(rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al obtener líderes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { cedula, nombre, apellidos, sexo, ciudad_id, direccion, telefono, email, usuario, clave } = body;

    if (!cedula || !nombre || !apellidos) {
      return NextResponse.json({ error: 'Cédula, nombre y apellidos son requeridos' }, { status: 400 });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO lideres (cedula, nombre, apellidos, sexo, ciudad_id, direccion, telefono, email, usuario, clave, ${LIDER_EXTRA_CAMPOS.join(', ')})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cedula.trim(), nombre.trim(), apellidos.trim(),
        sexo || null, ciudad_id || null,
        (direccion || '').trim(), (telefono || '').trim(),
        email?.trim() || null, usuario?.trim() || null, clave?.trim() || null,
        ...liderExtraValores(body),
      ]
    );

    return NextResponse.json({ id: result.insertId, cedula, nombre, apellidos }, { status: 201 });
  } catch (error: unknown) {
    const mysqlError = error as { code?: string; message?: string };
    if (mysqlError.code === 'ER_DUP_ENTRY') {
      const msg = mysqlError.message?.includes('usuario') ? 'Ya existe un líder con ese usuario' : 'Ya existe un líder con esa cédula';
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    if (esReferenciaInvalida(error)) {
      return NextResponse.json({ error: 'El barrio o el puesto de votación no existe' }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Error al crear líder' }, { status: 500 });
  }
}
