'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import LiderForm from '@/components/LiderForm';
import { LiderFormData } from '@/types';

export default function MiCuentaPage() {
  const router = useRouter();
  const [lider, setLider] = useState<LiderFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    fetch('/api/captura/mi-cuenta')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { setLider(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleSubmit = async (data: Record<string, unknown>) => {
    setSaving(true);
    setError('');
    setSuccess(false);
    const res = await fetch('/api/captura/mi-cuenta', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(result.error || 'Error al guardar');
      return;
    }
    setSuccess(true);
    // Vuelve a mostrar los datos guardados; si la clave se dejó vacía, sigue la anterior
    const guardado = data as unknown as LiderFormData;
    setLider({ ...guardado, clave: guardado.clave || lider?.clave || '' });
    setFormKey((k) => k + 1);
    router.refresh();
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="h-8 bg-slate-100 rounded animate-pulse mb-4 w-32" />
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!lider) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <p className="text-red-600">No se pudieron cargar tus datos</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Mi cuenta</h2>
        <p className="text-slate-400 text-sm">{lider.nombre} {lider.apellidos} · CC {lider.cedula}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {error && (
          <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-5 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
            Tus datos se guardaron correctamente
          </div>
        )}
        <LiderForm
          key={formKey}
          defaultValues={lider}
          onSubmit={handleSubmit}
          isLoading={saving}
          modoCuenta
        />
      </div>
    </div>
  );
}
