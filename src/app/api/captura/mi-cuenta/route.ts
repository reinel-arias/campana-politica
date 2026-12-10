import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { readUsers } from '@/lib/auth';
import { getLiderIdDeToken, CON_ACCESO } from '@/app/captura/lider';
import { LIDER_EXTRA_COLUMNAS, LIDER_EXTRA_JOINS, LIDER_EXTRA_CAMPOS, liderExtraValores, esReferenciaInvalida } from '@/lib/liderExtra';

// Mi cuenta: el líder solo ve y modifica su propio registro (el id de su sesión).
// Nunca recibe un id del navegador. La cédula no se cambia aquí.

function liderIdDeSesion(req: NextRequest): number | null {
  return getLiderIdDeToken(req.cookies.get('captura-session')?.value);
}

export async function GET(req: NextRequest) {
  const id = liderIdDeSesion(req);
  if (!id) return NextResponse.json({ error: 'Sesión no válida' }, { status: 401 });
  try {
    // Incluye la clave: el líder puede ver la suya con "Mostrar clave" (igual que en la app principal)
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT l.cedula, l.nombre, l.apellidos, l.sexo, l.ciudad_id, l.direccion, l.telefono, l.email, l.usuario, l.clave, ${LIDER_EXTRA_COLUMNAS}
       FROM lideres l ${LIDER_EXTRA_JOINS} WHERE l.id = ? AND ${CON_ACCESO}`,
      [id],
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al obtener tus datos' }, { status: 500 });
  }
}

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
// Sin mayúsculas ni tildes, como compara la base (utf8mb4_0900_ai_ci)
const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Igual que en LiderForm (modo cuenta)
const USUARIO_VALIDO =/^[A-Za-z0-9._-]{3,50}$/;

export async function PUT(req: NextRequest) {
  const id = liderIdDeSesion(req);
  if (!id) return NextResponse.json({ error: 'Sesión no válida' }, { status: 401 });
  try {
    const body = await req.json();
    const nombre = texto(body.nombre, 100);
    const apellidos = texto(body.apellidos, 100);
    const email = texto(body.email, 255);
    const clave = texto(body.clave, 255);
    const usuario = typeof body.usuario === 'string' ? body.usuario.trim() : '';
    const sexo = body.sexo === 'M' || body.sexo === 'F' ? body.sexo : null;
    const ciudadId = Number.isInteger(Number(body.ciudad_id)) && Number(body.ciudad_id) > 0 ? Number(body.ciudad_id) : null;

    if (nombre.length < 2 || apellidos.length < 2) {
      return NextResponse.json({ error: 'Nombre y apellidos son requeridos' }, { status: 400 });
    }
    if (!sexo) return NextResponse.json({ error: 'Selecciona el sexo' }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 });
    }
    if (!USUARIO_VALIDO.test(usuario)) {
      return NextResponse.json({ error: 'Usuario: de 3 a 50 caracteres, solo letras, números, punto, guion o guion bajo' }, { status: 400 });
    }
    // No puede coincidir con un administrador de la app principal
    const admins = Array.from(readUsers().keys()).map(normalizar);
    if (admins.includes(normalizar(usuario))) {
      return NextResponse.json({ error: 'Ese usuario ya está en uso' }, { status: 409 });
    }
    // Ni con otro líder (la base compara sin mayúsculas ni tildes; el índice único lo garantiza)
    const [otros] = await pool.query<RowDataPacket[]>('SELECT id FROM lideres WHERE usuario = ? AND id <> ?', [usuario, id]);
    if (otros.length > 0) return NextResponse.json({ error: 'Ese usuario ya está en uso' }, { status: 409 });

    const fields = ['nombre=?', 'apellidos=?', 'sexo=?', 'ciudad_id=?', 'direccion=?', 'telefono=?', 'email=?', 'usuario=?'];
    const values: unknown[] = [nombre, apellidos, sexo, ciudadId, texto(body.direccion, 255), texto(body.telefono, 20), email || null, usuario];
    fields.push(...LIDER_EXTRA_CAMPOS.map((c) => `${c}=?`));
    values.push(...liderExtraValores(body));
    if (clave) {
      fields.push('clave=?');
      values.push(clave);
    }
    values.push(id);

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE lideres SET ${fields.join(', ')} WHERE id=? AND ${CON_ACCESO}`,
      values,
    );
    if (result.affectedRows === 0) return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    // Dos líderes tomando el mismo usuario a la vez: lo detiene el índice único
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Ese usuario ya está en uso' }, { status: 409 });
    }
    if (esReferenciaInvalida(error)) {
      return NextResponse.json({ error: 'El barrio o el puesto de votación no existe' }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Error al guardar tus datos' }, { status: 500 });
  }
}
