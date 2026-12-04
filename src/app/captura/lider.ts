import { cookies } from 'next/headers';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { Comuna, Zona } from '@/types';
import { verifyToken } from '@/lib/auth';

export interface LiderSesion { nombre: string; apellidos: string; cedula: string }

// Id del líder de la cookie captura-session (o null si no hay sesión válida)
export function getLiderIdDeToken(token: string | undefined): number | null {
  const id = token ? Number(verifyToken(token, 'captura')) : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Condición para que un líder pueda usar el portal (si le quitan el usuario, pierde el acceso)
export const CON_ACCESO = "usuario IS NOT NULL AND usuario <> ''";

// Líder dueño de la cookie captura-session (o null si no hay sesión válida)
export async function getLiderDeSesion(): Promise<LiderSesion | null> {
  const id = getLiderIdDeToken(cookies().get('captura-session')?.value);
  if (!id) return null;
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT nombre, apellidos, cedula FROM lideres WHERE id = ? AND ${CON_ACCESO}`,
    [id],
  );
  return rows.length > 0 ? rows[0] as LiderSesion : null;
}

export async function getComunas(): Promise<Comuna[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, nombre FROM comunas ORDER BY nombre',
  );
  return rows as Comuna[];
}

export async function getZonas(): Promise<Zona[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, codigo FROM zonas ORDER BY codigo',
  );
  return rows as Zona[];
}
