import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

export default function SaveButton({ recipeId }: { recipeId: string }) {
  const [saved, setSaved] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await api.get('/users/me/saved');
        if (mounted) {
          const isSaved = data.some((recipe: any) => recipe._id === recipeId);
          setSaved(isSaved);
        }
      } catch (e) {
        console.error('Error comprobando guardado:', e);
      }
    })();
    return () => { mounted = false; };
  }, [recipeId]);

  const toggle = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (!saved) {
        await api.post(`/users/me/saved/${recipeId}`);
        await api.post(`/recommendations/me/feedback`, { recipeId, action: 'save' });
        setSaved(true);
        toast.showToast('Receta guardada para más tarde', 'success');
      } else {
        await api.delete(`/users/me/saved/${recipeId}`);
        await api.post(`/recommendations/me/feedback`, { recipeId, action: 'unsave' });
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
