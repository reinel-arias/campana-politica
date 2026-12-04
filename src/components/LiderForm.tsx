'use client';

import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ciudad, LiderFormData } from '@/types';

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
});

// Mi cuenta: la cédula es de solo lectura (y la API la ignora), así que no se valida;
// el usuario es obligatorio y con el mismo formato que exige la API
const schemaCuenta = schema.extend({
  cedula:  z.string(),
  usuario: z.string().trim().regex(/^[A-Za-z0-9._-]{3,50}$/, 'De 3 a 50 caracteres: letras, números, punto, guion o guion bajo'),
});

type FormValues = z.infer<typeof schema>;
type SubmitValues = Omit<FormValues, 'ciudad_id'> & { ciudad_id: number | null };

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

  useEffect(() => {
    fetch('/api/ciudades')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCiudades)
      .catch(() => setCiudades([]));
  }, []);

  const { register, control, handleSubmit, formState: { errors } } = useForm<FormValues>({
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
    },
  });

  return (
    <form
      onSubmit={handleSubmit((data) => onSubmit({ ...data, ciudad_id: data.ciudad_id ? Number(data.ciudad_id) : null }))}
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
      </div>
      <Field label="Dirección" error={errors.direccion?.message}>
        <input {...register('direccion')} placeholder="Dirección completa" className={inputCls(!!errors.direccion)} />
      </Field>
      <Field label="Correo electrónico" error={errors.email?.message}>
        <input {...register('email')} type="email" placeholder="correo@ejemplo.com" className={inputCls(!!errors.email)} />
      </Field>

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
