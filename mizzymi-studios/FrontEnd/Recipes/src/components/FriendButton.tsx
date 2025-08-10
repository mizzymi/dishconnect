import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

type RelStatus = 'self'|'friends'|'requested'|'incoming'|'none';

export default function FriendButton({ targetUserId }: { targetUserId: string }) {
  const [status, setStatus] = useState<RelStatus>('none');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const fetchStatus = async () => {
    try {
      const res = await api.get(`/users/${targetUserId}/relationship`);
      setStatus(res.data?.status || 'none');
    } catch {
      setStatus('none');
    }
  };

  useEffect(() => { fetchStatus(); }, [targetUserId]);

  const request = async () => {
    setLoading(true);
    try {
      await api.post(`/users/${targetUserId}/friends/request`);
      setStatus('requested');
      toast.showToast('Solicitud enviada', 'success');
    } catch (e:any) {
      const s = e?.response?.status;
      if (s === 401) toast.showToast('Inicia sesión para agregar amigos', 'error');
      else toast.showToast(e?.response?.data?.message || 'No se pudo enviar la solicitud', 'error');
    } finally {
      setLoading(false);
    }
  };

  const accept = async () => {
    setLoading(true);
    try {
      await api.post(`/users/${targetUserId}/friends/accept`);
      setStatus('friends');
      toast.showToast('Ahora sois amigos', 'success');
    } catch {
      toast.showToast('No se pudo aceptar', 'error');
    } finally {
      setLoading(false);
    }
  };

  const remove = async () => {
    setLoading(true);
    try {
      await api.delete(`/users/${targetUserId}/friends`);
      setStatus('none');
      toast.showToast('Amistad eliminada', 'info');
    } catch {
      toast.showToast('No se pudo eliminar', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Render según estado
  if (status === 'self') return null;
  if (status === 'friends') return <button className="btn-friend btn-secondary" onClick={remove} disabled={loading}>Eliminar amigo</button>;
  if (status === 'requested') return <button className="btn-friend btn-secondary" disabled>Solicitud enviada</button>;
  if (status === 'incoming') return <button className="btn-friend btn-primary" onClick={accept} disabled={loading}>Aceptar solicitud</button>;
  return <button className="btn-friend btn-secondary" onClick={request} disabled={loading}>Agregar amigo</button>;
}
