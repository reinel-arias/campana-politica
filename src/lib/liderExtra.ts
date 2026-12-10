// Campos opcionales del líder: fecha de nacimiento, barrio y puesto de votación.
// La comuna sale del barrio y la zona del puesto (como en colaboradores).

// Columnas para un SELECT sobre "lideres l" con LIDER_EXTRA_JOINS.
// La fecha va como texto AAAA-MM-DD para que no se corra de día por la zona horaria.
export const LIDER_EXTRA_COLUMNAS = `
  DATE_FORMAT(l.fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
  l.barrio_id, l.puesto_votacion_id,
  b.comuna_id AS initial_comuna_id, p.zona_id AS initial_zona_id`;

export const LIDER_EXTRA_JOINS = `
  LEFT JOIN barrios b ON b.id = l.barrio_id
  LEFT JOIN puestos_votacion p ON p.id = l.puesto_votacion_id`;

// Para INSERT/UPDATE: en este orden
export const LIDER_EXTRA_CAMPOS = ['fecha_nacimiento', 'barrio_id', 'puesto_votacion_id'];

const idValido = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const fechaValida = (v: unknown) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : null;
};

// Valores para LIDER_EXTRA_CAMPOS; lo vacío o inválido queda en NULL
export function liderExtraValores(body: Record<string, unknown>): unknown[] {
  return [fechaValida(body.fecha_nacimiento), idValido(body.barrio_id), idValido(body.puesto_votacion_id)];
}

// Barrio o puesto que no existe (falla la FK)
export const esReferenciaInvalida = (error: unknown) =>
  (error as { code?: string }).code === 'ER_NO_REFERENCED_ROW_2';
