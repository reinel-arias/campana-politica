import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { verifyToken } from '@/lib/auth';

// Mi cuenta: el líder solo ve y modifica su propio registro (el de su sesión).
// Nunca recibe un id del navegador. Cédula y usuario no se cambian aquí.

function usuarioDeSesion(req: NextRequest): string | null {
  const token = req.cookies.get('captura-session')?.value;
  return token ? verifyToken(token, 'captura') : null;
}

export async function GET(req: NextRequest) {
  const usuario = usuarioDeSesion(req);
  if (!usuario) return NextResponse.json({ error: 'Sesión no válida' }, { status: 401 });
  try {
    // Incluye la clave: el líder puede ver la suya con "Mostrar clave" (igual que en la app principal)
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT cedula, nombre, apellidos, sexo, ciudad_id, direccion, telefono, email, usuario, clave FROM lideres WHERE usuario = ?',
      [usuario],
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al obtener tus datos' }, { status: 500 });
  }
}

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function PUT(req: NextRequest) {
  const usuario = usuarioDeSesion(req);
  if (!usuario) return NextResponse.json({ error: 'Sesión no válida' }, { status: 401 });
  try {
    const body = await req.json();
    const nombre = texto(body.nombre, 100);
    const apellidos = texto(body.apellidos, 100);
    const email = texto(body.email, 255);
    const clave = texto(body.clave, 255);
    const sexo = body.sexo === 'M' || body.sexo === 'F' ? body.sexo : null;
    const ciudadId = Number.isInteger(Number(body.ciudad_id)) && Number(body.ciudad_id) > 0 ? Number(body.ciudad_id) : null;

    if (nombre.length < 2 || apellidos.length < 2) {
      return NextResponse.json({ error: 'Nombre y apellidos son requeridos' }, { status: 400 });
    }
    if (!sexo) return NextResponse.json({ error: 'Selecciona el sexo' }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 });
    }

    const fields = ['nombre=?', 'apellidos=?', 'sexo=?', 'ciudad_id=?', 'direccion=?', 'telefono=?', 'email=?'];
    const values: unknown[] = [nombre, apellidos, sexo, ciudadId, texto(body.direccion, 255), texto(body.telefono, 20), email || null];
    if (clave) {
      fields.push('clave=?');
      values.push(clave);
    }
    values.push(usuario);

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE lideres SET ${fields.join(', ')} WHERE usuario=?`,
      values,
    );
    if (result.affectedRows === 0) return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al guardar tus datos' }, { status: 500 });
  }
}
