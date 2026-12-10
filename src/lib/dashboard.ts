import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

// Consultas del Dashboard (solo lecturas). Todo se calcula con datos existentes.

export interface EstadoGestiones { total: number; realizadas: number; pendientes: number; vencidas: number }

export interface GestionProxima {
  tipo: 'lider' | 'referido';
  persona_id: number;
  nombre: string;
  descripcion: string;
  fecha_limite: string;   // AAAA-MM-DD
  dias: number;           // negativo = vencida
}

export interface Fila { label: string; value: number; href?: string; nota?: string }

export interface Dashboard {
  lideres: number;
  lideresConAcceso: number;
  referidos: number;
  gestionesLideres: EstadoGestiones;
  gestionesReferidos: EstadoGestiones;
  proximas: GestionProxima[];
  topLideres: Fila[];
  porComuna: Fila[];
  semanas: { inicio: string; fin: string; value: number }[];   // fechas AAAA-MM-DD
  sexoReferidos: { M: number; F: number; otro: number };
  sexoLideres: { M: number; F: number; otro: number };
  habilidades: Fila[];
  completitud: Fila[];   // value = cantidad de líderes con el dato
}

const n = (v: unknown) => Number(v ?? 0);

async function q<T = RowDataPacket>(sql: string): Promise<T[]> {
  const [rows] = await pool.query<RowDataPacket[]>(sql);
  return rows as T[];
}

const estadoSql = (tabla: string) => `
  SELECT COUNT(*) AS total,
         SUM(gestionado = 1) AS realizadas,
         SUM(gestionado = 0 AND fecha_limite >= CURDATE()) AS pendientes,
         SUM(gestionado = 0 AND fecha_limite <  CURDATE()) AS vencidas
  FROM ${tabla}`;

const aEstado = (r: RowDataPacket): EstadoGestiones => ({
  total: n(r.total), realizadas: n(r.realizadas), pendientes: n(r.pendientes), vencidas: n(r.vencidas),
});

const SEMANAS = 12;
const COMUNAS_VISIBLES = 8;

export async function getDashboard(): Promise<Dashboard> {
  const [
    [lid], [col], [gl], [gr], proximas, top, comunas, dias, sexoC, sexoL, [hab], [comp],
  ] = await Promise.all([
    q(`SELECT COUNT(*) AS total, SUM(usuario IS NOT NULL AND usuario <> '') AS con_acceso FROM lideres`),
    q(`SELECT COUNT(*) AS total FROM colaboradores`),
    q(estadoSql('gestiones_lideres')),
    q(estadoSql('gestiones')),
    // Pendientes de ambos tipos, primero las vencidas y las más cercanas
    q<GestionProxima>(`
      SELECT * FROM (
        SELECT 'lider' AS tipo, l.id AS persona_id, CONCAT(l.nombre, ' ', l.apellidos) AS nombre, g.descripcion,
               DATE_FORMAT(g.fecha_limite, '%Y-%m-%d') AS fecha_limite, DATEDIFF(g.fecha_limite, CURDATE()) AS dias
        FROM gestiones_lideres g JOIN lideres l ON l.id = g.lider_id WHERE g.gestionado = 0
        UNION ALL
        SELECT 'referido', c.id, CONCAT(c.nombre, ' ', c.apellidos), g.descripcion,
               DATE_FORMAT(g.fecha_limite, '%Y-%m-%d'), DATEDIFF(g.fecha_limite, CURDATE())
        FROM gestiones g JOIN colaboradores c ON c.id = g.colaborador_id WHERE g.gestionado = 0
      ) x ORDER BY dias ASC, nombre LIMIT 6`),
    q(`
      SELECT l.cedula, CONCAT(l.nombre, ' ', l.apellidos) AS nombre, COUNT(*) AS total
      FROM lideres l JOIN colaboradores c ON c.lider_cedula = l.cedula
      GROUP BY l.id, l.cedula, l.nombre, l.apellidos
      ORDER BY total DESC, nombre LIMIT 10`),
    q(`
      SELECT co.nombre, COUNT(*) AS total
      FROM colaboradores c
      LEFT JOIN barrios b ON b.id = c.barrio_id
      LEFT JOIN comunas co ON co.id = b.comuna_id
      GROUP BY co.id, co.nombre
      ORDER BY total DESC, co.nombre`),
    q(`
      SELECT DATEDIFF(CURDATE(), DATE(creado_en)) AS hace, COUNT(*) AS total
      FROM colaboradores
      WHERE creado_en >= CURDATE() - INTERVAL ${SEMANAS * 7 - 1} DAY
      GROUP BY hace`),
    q(`SELECT sexo, COUNT(*) AS total FROM colaboradores GROUP BY sexo`),
    q(`SELECT sexo, COUNT(*) AS total FROM lideres GROUP BY sexo`),
    q(`
      SELECT SUM(h.vehiculo) AS vehiculo, SUM(h.perifoneo) AS perifoneo,
             SUM(h.orador_publico) AS orador, SUM(h.redes_sociales) AS redes
      FROM habilidades_colaborador h JOIN colaboradores c ON c.id = h.colaborador_id`),
    q(`
      SELECT SUM(fecha_nacimiento IS NOT NULL) AS fecha,
             SUM(barrio_id IS NOT NULL) AS barrio,
             SUM(puesto_votacion_id IS NOT NULL) AS puesto,
             SUM(telefono IS NOT NULL AND telefono <> '') AS telefono,
             SUM(email IS NOT NULL AND email <> '') AS email,
             SUM(usuario IS NOT NULL AND usuario <> '') AS acceso
      FROM lideres`),
  ]);

  // Comunas: las más grandes con nombre; el resto en "Otras"; aparte "Sin comuna"
  const conNombre = comunas.filter((c) => c.nombre);
  const sinComuna = comunas.filter((c) => !c.nombre).reduce((s, c) => s + n(c.total), 0);
  const visibles = conNombre.slice(0, COMUNAS_VISIBLES).map((c) => ({ label: String(c.nombre), value: n(c.total) }));
  const resto = conNombre.slice(COMUNAS_VISIBLES);
  const porComuna: Fila[] = [...visibles];
  if (resto.length) porComuna.push({ label: 'Otras', value: resto.reduce((s, c) => s + n(c.total), 0), nota: `${resto.length} comunas` });
  if (sinComuna) porComuna.push({ label: 'Sin comuna', value: sinComuna });

  // Semanas: la última termina hoy; cada una cubre 7 días
  const hoy = new Date();
  const fecha = (haceDias: number) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - haceDias);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const semanas = Array.from({ length: SEMANAS }, (_, i) => {
    const desde = (SEMANAS - 1 - i) * 7 + 6, hasta = (SEMANAS - 1 - i) * 7;
    const value = dias.filter((d) => n(d.hace) >= hasta && n(d.hace) <= desde).reduce((s, d) => s + n(d.total), 0);
    return { inicio: fecha(desde), fin: fecha(hasta), value };
  });

  const sexo = (rows: RowDataPacket[]) => ({
    M: n(rows.find((r) => r.sexo === 'M')?.total),
    F: n(rows.find((r) => r.sexo === 'F')?.total),
    otro: rows.filter((r) => r.sexo !== 'M' && r.sexo !== 'F').reduce((s, r) => s + n(r.total), 0),
  });

  return {
    lideres: n(lid.total),
    lideresConAcceso: n(lid.con_acceso),
    referidos: n(col.total),
    gestionesLideres: aEstado(gl),
    gestionesReferidos: aEstado(gr),
    proximas: proximas.map((p) => ({ ...p, persona_id: n(p.persona_id), dias: n(p.dias) })),
    topLideres: top.map((t) => ({ label: String(t.nombre), value: n(t.total), href: `/colaboradores?lider_cedula=${encodeURIComponent(t.cedula)}` })),
    porComuna,
    semanas,
    sexoReferidos: sexo(sexoC),
    sexoLideres: sexo(sexoL),
    habilidades: [
      { label: 'Vehículo', value: n(hab?.vehiculo) },
      { label: 'Perifoneo', value: n(hab?.perifoneo) },
      { label: 'Orador público', value: n(hab?.orador) },
      { label: 'Redes sociales', value: n(hab?.redes) },
    ].sort((a, b) => b.value - a.value),
    completitud: [
      { label: 'Teléfono', value: n(comp?.telefono) },
      { label: 'Acceso al portal', value: n(comp?.acceso) },
      { label: 'Email', value: n(comp?.email) },
      { label: 'Fecha de nacimiento', value: n(comp?.fecha) },
      { label: 'Barrio', value: n(comp?.barrio) },
      { label: 'Puesto de votación', value: n(comp?.puesto) },
    ],
  };
}
