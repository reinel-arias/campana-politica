import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { LIDER_EXTRA_COLUMNAS, LIDER_EXTRA_JOINS, LIDER_EXTRA_CAMPOS, liderExtraValores, esReferenciaInvalida } from '@/lib/liderExtra';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT l.*, ${LIDER_EXTRA_COLUMNAS} FROM lideres l ${LIDER_EXTRA_JOINS} WHERE l.id = ?`,
      [params.id]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    }
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al obtener líder' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const { cedula, nombre, apellidos, sexo, ciudad_id, direccion, telefono, email, usuario, clave } = body;

    if (!cedula || !nombre || !apellidos) {
      return NextResponse.json({ error: 'Cédula, nombre y apellidos son requeridos' }, { status: 400 });
    }

    const fields = ['cedula=?', 'nombre=?', 'apellidos=?', 'sexo=?', 'ciudad_id=?', 'direccion=?', 'telefono=?', 'email=?', 'usuario=?'];
    const values: unknown[] = [
      cedula.trim(), nombre.trim(), apellidos.trim(),
      sexo || null, ciudad_id || null,
      (direccion || '').trim(), (telefono || '').trim(),
      email?.trim() || null, usuario?.trim() || null,
    ];
    fields.push(...LIDER_EXTRA_CAMPOS.map((c) => `${c}=?`));
    values.push(...liderExtraValores(body));
    if (clave?.trim()) {
      fields.push('clave=?');
      values.push(clave.trim());
    }
    values.push(params.id);

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE lideres SET ${fields.join(', ')} WHERE id=?`,
      values
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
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
    return NextResponse.json({ error: 'Error al actualizar líder' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const [colRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM colaboradores c JOIN lideres l ON c.lider_cedula = l.cedula WHERE l.id = ?',
      [params.id]
    );
    if ((colRows[0] as { total: number }).total > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar: el líder tiene colaboradores asignados' },
        { status: 409 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM lideres WHERE id = ?', [params.id]);
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al eliminar líder' }, { status: 500 });
  }
}
