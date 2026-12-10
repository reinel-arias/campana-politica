'use client';

import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DatePicker, { registerLocale } from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { es } from 'date-fns/locale';
import { Ciudad, Comuna, Barrio, Zona, PuestoVotacion, LiderFormData } from '@/types';

registerLocale('es', es);

// La fecha viaja como texto AAAA-MM-DD; se convierte en fecha local (sin UTC) para no correr el día
const aFecha = (s: string) => {
  const [a, m, d] = s.split('-').map(Number);
  return a && m && d ? new Date(a, m - 1, d) : null;
};
const aTexto = (f: Date) =>
  `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;

const aId = (s: string) => (s ? Number(s) : null);

const schema = z.object({
  cedula:    z.string().min(5, 'Mínimo 5 caracteres').max(20),
  nombre:    z.string().min(2, 'Mínimo 2 caracteres').max(100),
  apellidos: z.string().min(2, 'Mínimo 2 caracteres').max(100),
  sexo:      z.enum(['M', 'F'], { message: 'Selecciona el sexo' }),
  ciudad_id: z.string(),
  direccion: z.string().max(255),
  telefono:  z.string().max(20),
  email:     z.union([z.string().email('Email inválido'), z.literal('')]),
  usuario:   z.string().max(100),
  clave:     z.string().max(255),
  fecha_nacimiento:   z.string(),
  barrio_id:          z.string(),
  puesto_votacion_id: z.string(),
});

// Mi cuenta: la cédula es de solo lectura (y la API la ignora), así que no se valida;
// el usuario es obligatorio y con el mismo formato que exige la API
const schemaCuenta = schema.extend({
  cedula:  z.string(),
  usuario: z.string().trim().regex(/^[A-Za-z0-9._-]{3,50}$/, 'De 3 a 50 caracteres: letras, números, punto, guion o guion bajo'),
});

type FormValues = z.infer<typeof schema>;
type SubmitValues = Omit<FormValues, 'ciudad_id' | 'barrio_id' | 'puesto_votacion_id'> & {
  ciudad_id: number | null;
  barrio_id: number | null;
  puesto_votacion_id: number | null;
};

interface Props {
  defaultValues?: Partial<LiderFormData>;
  onSubmit: (data: SubmitValues) => Promise<void>;
  isLoading?: boolean;
  // Mi cuenta (portal del líder): cédula de solo lectura; si se borra la clave, no se cambia
  modoCuenta?: boolean;
}

export default function LiderForm({ defaultValues, onSubmit, isLoading, modoCuenta }: Props) {
  const [showClave, setShowClave] = useState(false);
  const [ciudades, setCiudades] = useState<Ciudad[]>([]);
  const [comunas, setComunas] = useState<Comuna[]>([]);
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [barrios, setBarrios] = useState<Barrio[]>([]);
  const [puestos, setPuestos] = useState<PuestoVotacion[]>([]);
  const [comunaId, setComunaId] = useState(defaultValues?.initial_comuna_id ? String(defaultValues.initial_comuna_id) : '');
  const [zonaId, setZonaId] = useState(defaultValues?.initial_zona_id ? String(defaultValues.initial_zona_id) : '');

  useEffect(() => {
    const cargar = <T,>(url: string, set: (v: T[]) => void) =>
      fetch(url).then((r) => (r.ok ? r.json() : [])).then(set).catch(() => set([]));
    cargar('/api/ciudades', setCiudades);
    cargar('/api/comunas', setComunas);
    cargar('/api/zonas', setZonas);
  }, []);

  // Cascadas: los barrios de la comuna y los puestos de la zona elegidas
  useEffect(() => {
    if (!comunaId) { setBarrios([]); return; }
    fetch(`/api/barrios?comuna_id=${comunaId}`)
      .then((r) => (r.ok ? r.json() : [])).then(setBarrios).catch(() => setBarrios([]));
  }, [comunaId]);

  useEffect(() => {
    if (!zonaId) { setPuestos([]); return; }
    fetch(`/api/puestos?zona_id=${zonaId}`)
      .then((r) => (r.ok ? r.json() : [])).then(setPuestos).catch(() => setPuestos([]));
  }, [zonaId]);

  const { register, control, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(modoCuenta ? schemaCuenta : schema),
    defaultValues: {
      cedula:    defaultValues?.cedula    ?? '',
      nombre:    defaultValues?.nombre    ?? '',
      apellidos: defaultValues?.apellidos ?? '',
      sexo:      (defaultValues?.sexo ?? undefined) as 'M' | 'F' | undefined,
      ciudad_id: defaultValues?.ciudad_id ? String(defaultValues.ciudad_id) : '',
      direccion: defaultValues?.direccion ?? '',
      telefono:  defaultValues?.telefono  ?? '',
      email:     defaultValues?.email     ?? '',
      usuario:   defaultValues?.usuario   ?? '',
      clave:     defaultValues?.clave ?? '',
      fecha_nacimiento:   defaultValues?.fecha_nacimiento ?? '',
      barrio_id:          defaultValues?.barrio_id ? String(defaultValues.barrio_id) : '',
      puesto_votacion_id: defaultValues?.puesto_votacion_id ? String(defaultValues.puesto_votacion_id) : '',
    },
  });

  return (
    <form
      onSubmit={handleSubmit((data) => onSubmit({
        ...data,
        ciudad_id: aId(data.ciudad_id),
        barrio_id: aId(data.barrio_id),
        puesto_votacion_id: aId(data.puesto_votacion_id),
      }))}
      className="space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Cédula *" error={errors.cedula?.message}>
          <input {...register('cedula')} readOnly={modoCuenta} placeholder="Ej: 1234567890" className={`${inputCls(!!errors.cedula)} ${modoCuenta ? lectura : ''}`} />
        </Field>
        <Field label="Teléfono" error={errors.telefono?.message}>
          <input {...register('telefono')} placeholder="Ej: 3001234567" className={inputCls(!!errors.telefono)} />
        </Field>
        <Field label="Nombre *" error={errors.nombre?.message}>
          <input {...register('nombre')} placeholder="Nombre" className={inputCls(!!errors.nombre)} />
        </Field>
        <Field label="Apellidos *" error={errors.apellidos?.message}>
          <input {...register('apellidos')} placeholder="Apellidos" className={inputCls(!!errors.apellidos)} />
        </Field>
        <Field label="Sexo *" error={errors.sexo?.message}>
          <select {...register('sexo')} className={inputCls(!!errors.sexo)}>
            <option value="">Seleccionar...</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </select>
        </Field>
        <Field label="Ciudad" error={errors.ciudad_id?.message}>
          <Controller
            name="ciudad_id"
            control={control}
            render={({ field }) => (
              <select {...field} className={inputCls(!!errors.ciudad_id)}>
                <option value="">Seleccionar...</option>
                {ciudades.map((c) => (
                  <option key={c.id} value={String(c.id)}>{c.nombre}</option>
                ))}
              </select>
            )}
          />
        </Field>
        <Field label="Fecha de nacimiento">
          <Controller
            name="fecha_nacimiento"
            control={control}
            render={({ field }) => (
              <DatePicker
                locale="es"
                dateFormat="dd/MM/yyyy"
                placeholderText="dd/mm/aaaa"
                showYearDropdown
                scrollableYearDropdown
                yearDropdownItemNumber={80}
                maxDate={new Date()}
                isClearable
                selected={field.value ? aFecha(field.value) : null}
                onChange={(fecha: Date | null) => field.onChange(fecha ? aTexto(fecha) : '')}
              />
            )}
          />
        </Field>
      </div>
      <Field label="Dirección" error={errors.direccion?.message}>
        <input {...register('direccion')} placeholder="Dirección completa" className={inputCls(!!errors.direccion)} />
      </Field>
      <Field label="Correo electrónico" error={errors.email?.message}>
        <input {...register('email')} type="email" placeholder="correo@ejemplo.com" className={inputCls(!!errors.email)} />
      </Field>

      {/* Cascadas Comuna → Barrio y Zona → Puesto (todo opcional) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Comuna">
          <select
            value={comunaId}
            onChange={(e) => { setComunaId(e.target.value); setValue('barrio_id', ''); }}
            className={inputCls(false)}
          >
            <option value="">Sin comuna</option>
            {comunas.map((c) => <option key={c.id} value={String(c.id)}>{c.nombre}</option>)}
          </select>
        </Field>
        <Field label="Barrio">
          <Controller
            name="barrio_id"
            control={control}
            render={({ field }) => (
              <select {...field} disabled={!comunaId} className={inputCls(false)}>
                <option value="">{comunaId ? 'Sin barrio' : 'Primero selecciona una comuna'}</option>
                {barrios.map((b) => <option key={b.id} value={String(b.id)}>{b.nombre}</option>)}
              </select>
            )}
          />
        </Field>
        <Field label="Zona de votación">
          <select
            value={zonaId}
            onChange={(e) => { setZonaId(e.target.value); setValue('puesto_votacion_id', ''); }}
            className={inputCls(false)}
          >
            <option value="">Sin zona</option>
            {zonas.map((z) => <option key={z.id} value={String(z.id)}>Zona {z.codigo}</option>)}
          </select>
        </Field>
        <Field label="Puesto de votación">
          <Controller
            name="puesto_votacion_id"
            control={control}
            render={({ field }) => (
              <select {...field} disabled={!zonaId} className={inputCls(false)}>
                <option value="">{zonaId ? 'Sin puesto' : 'Primero selecciona una zona'}</option>
                {puestos.map((p) => <option key={p.id} value={String(p.id)}>{p.codigo} — {p.nombre}</option>)}
              </select>
            )}
          />
        </Field>
      </div>

      <div className="border-t border-slate-100 pt-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">{modoCuenta ? 'Acceso al portal' : 'Acceso al portal de captura'}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Usuario" error={errors.usuario?.message}>
            <input {...register('usuario')} placeholder="usuario_captura" autoComplete="off" className={inputCls(!!errors.usuario)} />
          </Field>
          <Field label="Clave" error={errors.clave?.message}>
            <div className="relative">
              <input
                {...register('clave')}
                type={showClave ? 'text' : 'password'}
                placeholder="Clave de acceso"
                autoComplete="new-password"
                className={`${inputCls(!!errors.clave)} pr-24`}
              />
              <button
                type="button"
                onClick={() => setShowClave(v => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                {showClave ? 'Ocultar' : 'Mostrar clave'}
              </button>
            </div>
          </Field>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Guardando...' : modoCuenta ? 'Guardar cambios' : 'Guardar Líder'}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

const lectura = '!bg-slate-100 text-slate-500 cursor-not-allowed';

function inputCls(hasError: boolean) {
  return `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
    hasError ? 'border-red-400 bg-red-50' : 'border-slate-300 bg-white'
  }`;
}
