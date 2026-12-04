import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const SECRET = process.env.AUTH_SECRET ?? 'campana-key-2024';

export function readUsers(filename = 'users.txt'): Map<string, string> {
  const map = new Map<string, string>();
  try {
    const filePath = path.resolve(process.cwd(), filename);
    const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      const i = t.indexOf(':');
      if (i < 1) continue;
      map.set(t.slice(0, i), t.slice(i + 1));
    }
  } catch (err) {
    console.error(`[auth] No se pudo leer ${filename}:`, err);
  }
  return map;
}

export function verifyCredentials(username: string, password: string, filename = 'users.txt'): boolean {
  return readUsers(filename).get(username) === password;
}

// Tipo de sesión: 'main' (app principal) o 'captura' (portal de líderes).
// Va dentro de la firma para que un token de un tipo no sirva como el otro.
export type SessionScope = 'main' | 'captura';

// Duración de la sesión (cookie y vencimiento dentro de la firma)
export const SESION_SEGUNDOS = 60 * 60 * 8;

function hmacHex(payload: string, scope: SessionScope): string {
  return crypto.createHmac('sha256', SECRET).update(`${scope}:${payload}`).digest('hex');
}

// Token = base64url("<sujeto>|<vence>:<firma>"). El sujeto es el usuario en la app
// principal y el id del líder en el portal (así cambiar el usuario no afecta la sesión
// y una sesión vieja nunca sirve para otro líder). Validar igual en middleware.ts.
export function createToken(sujeto: string, scope: SessionScope): string {
  const payload = `${sujeto}|${Math.floor(Date.now() / 1000) + SESION_SEGUNDOS}`;
  return Buffer.from(`${payload}:${hmacHex(payload, scope)}`).toString('base64url');
}

// Devuelve el sujeto, o null si la firma no es válida o la sesión venció
export function verifyToken(token: string, scope: SessionScope): string | null {
  try {
    const raw = Buffer.from(token, 'base64url').toString('utf-8');
    const i = raw.lastIndexOf(':');
    const payload = raw.slice(0, i);
    const hash = raw.slice(i + 1);
    const j = payload.lastIndexOf('|');
    if (j < 1 || hash !== hmacHex(payload, scope)) return null;
    if (!(Number(payload.slice(j + 1)) > Date.now() / 1000)) return null;
    return payload.slice(0, j);
  } catch {
    return null;
  }
}
