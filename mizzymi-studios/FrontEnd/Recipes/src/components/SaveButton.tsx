import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

export default function SaveButton({ recipeId }: { recipeId: string }) {
  const [saved, setSaved] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  // carga inicial mínima (opcional): si estás en detalle y quieres saber si ya está guardada
  useEffect(() => {
    // si ya tienes el listado de guardadas en estado global, usa eso; si no, omite esta carga
  }, [recipeId]);

  const toggle = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (!saved) {
        await api.post(`/users/me/saved/${recipeId}`);
        setSaved(true);
        toast.showToast('Receta guardada para más tarde', 'success');
      } else {
        await api.delete(`/users/me/saved/${recipeId}`);
        setSaved(false);
        toast.showToast('Quitada de recetas guardadas', 'info');
      }
    } catch (e: any) {
      const st = e?.response?.status;
      if (st === 401 || st === 403) toast.showToast('Inicia sesión para guardar', 'error');
      else toast.showToast('No se pudo actualizar', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button className="btn btn-secondary" onClick={toggle} disabled={loading}>
      {saved ? '✓ Receta Guardada' : '＋ Guardar Receta'}
    </button>
  );
}
