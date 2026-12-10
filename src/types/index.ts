export interface Comuna {
  id: number;
  nombre: string;
  total_barrios?: number;
}

export interface Barrio {
  id: number;
  nombre: string;
  comuna_id: number;
  comuna_nombre?: string;
}

export interface Ciudad {
  id: number;
  nombre: string;
}

export interface Lider {
  id: number;
  cedula: string;
  nombre: string;
  apellidos: string;
  sexo?: 'M' | 'F' | null;
  ciudad_id?: number | null;
  direccion: string;
  telefono: string;
  email?: string | null;
  usuario?: string | null;
  clave?: string | null;
  fecha_nacimiento?: string | null;   // AAAA-MM-DD
  barrio_id?: number | null;
  puesto_votacion_id?: number | null;
  initial_comuna_id?: number | null;  // comuna del barrio (solo lectura)
  initial_zona_id?: number | null;    // zona del puesto (solo lectura)
  comuna_nombre?: string | null;      // descripciones (lista de líderes)
  barrio_nombre?: string | null;
  zona_codigo?: string | null;
  puesto_nombre?: string | null;
  creado_en?: string;
  total_colaboradores?: number;
}

export interface Habilidades {
  vehiculo: boolean;
  perifoneo: boolean;
  orador_publico: boolean;
  redes_sociales: boolean;
}

export interface Colaborador {
  id: number;
  cedula: string;
  nombre: string;
  apellidos: string;
  sexo: 'M' | 'F';
  fecha_nacimiento: string | null;
  direccion: string;
  telefono: string;
  email: string;
  lider_cedula: string;
  barrio_id?: number | null;
  barrio_nombre?: string;
  comuna_nombre?: string;
  puesto_votacion_id?: number | null;
  puesto_nombre?: string;
  puesto_codigo?: string;
  zona_codigo?: string;
  creado_en?: string;
  lider_nombre?: string;
  lider_apellidos?: string;
  habilidades?: Habilidades;
}

export interface LiderFormData {
  cedula: string;
  nombre: string;
  apellidos: string;
  sexo?: 'M' | 'F' | null;
  ciudad_id?: number | null;
  direccion: string;
  telefono: string;
  email?: string | null;
  usuario?: string | null;
  clave?: string | null;
  fecha_nacimiento?: string | null;
  barrio_id?: number | null;
  puesto_votacion_id?: number | null;
  initial_comuna_id?: number | null;
  initial_zona_id?: number | null;
}

// Gestión de un referido (colaborador_id) o de un líder (lider_id)
export interface Gestion {
  id: number;
  colaborador_id?: number;
  lider_id?: number;
  descripcion: string;
  delegado_a: string | null;
  fecha_limite: string;       // YYYY-MM-DD
  gestionado: boolean;
  fecha_ejecucion: string | null;
  creado_en?: string;
}

// Resumen por persona (referido o líder) en las pantallas de gestión
export interface GestionResumen {
  persona_id: number;
  nombre: string;
  apellidos: string;
  cedula: string;
  barrio_nombre: string | null;
  total: number;
  pendientes: number;
  vencidas: number;
  proxima_fecha: string | null;
}

export interface Zona {
  id: number;
  codigo: string;
  total_puestos?: number;
}

export interface PuestoVotacion {
  id: number;
  zona_id: number;
  codigo: string;
  nombre: string;
  direccion: string;
  num_mesas: number;
  zona_codigo?: string;
}

export interface ColaboradorFormData {
  cedula: string;
  nombre: string;
  apellidos: string;
  sexo: 'M' | 'F';
  fecha_nacimiento: string;
  direccion: string;
  telefono: string;
  email: string;
  lider_cedula: string;
  barrio_id?: number | null;
  puesto_votacion_id?: number | null;
}
