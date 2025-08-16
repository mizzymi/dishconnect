import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';
import { logout } from '../features/auth/authSlice';

export type Profile = { _id: string; username: string; email: string };
export type RecipeLite = { _id: string; title: string; description?: string; imageUrl?: string; avgRating?: number; createdAt?: string };
export type Friend = { _id: string; username: string };
export type IncomingReq = { from: { _id: string; username: string }, createdAt: string };
export type TabKey = 'saved' | 'mine' | 'friends';

export function useUserPanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myRecipes, setMyRecipes] = useState<RecipeLite[]>([]);
  const [saved, setSaved] = useState<RecipeLite[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incoming, setIncoming] = useState<IncomingReq[]>([]);
  const [tab, setTab] = useState<TabKey>('mine');
  const [loading, setLoading] = useState(true);

  const toast = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const backendBaseUrl = useMemo(() => 'https://backendrecipes.reimii.com', []);

  const loadFriends = useCallback(async () => {
    try {
      const [f, inc] = await Promise.all([
        api.get('/users/me/friends'),
        api.get('/users/me/friend-requests'),
      ]);
      setFriends(f.data || []);
      setIncoming(inc.data || []);
    } catch {
      toast.showToast('No se pudo cargar tus amigos', 'error');
    }
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, m, s] = await Promise.all([
        api.get('/users/me'),
        api.get('/users/me/recipes'),
        api.get('/users/me/saved'),
      ]);
      setProfile(p.data);
      setMyRecipes(m.data || []);
      setSaved(s.data || []);
      await loadFriends();
    } catch (e: any) {
      if (e?.response?.status === 401) navigate('/login');
      else toast.showToast('No se pudo cargar tu panel', 'error');
    } finally {
      setLoading(false);
    }
  }, [loadFriends, navigate, toast]);

  useEffect(() => { void load(); }, [load]);

  const removeSaved = useCallback(async (id: string) => {
    try {
      await api.delete(`/users/me/saved/${id}`);
      setSaved(prev => prev.filter(r => r._id !== id));
      toast.showToast('Quitada de guardadas', 'info');
    } catch {
      toast.showToast('No se pudo quitar', 'error');
    }
  }, [toast]);

  const acceptReq = useCallback(async (userId: string) => {
    try {
      await api.post(`/users/${userId}/friends/accept`);
      toast.showToast('Solicitud aceptada', 'success');
      await loadFriends();
    } catch {
      toast.showToast('No se pudo aceptar', 'error');
    }
  }, [loadFriends, toast]);

  const rejectReq = useCallback(async (userId: string) => {
    try {
      await api.post(`/users/${userId}/friends/reject`);
      toast.showToast('Solicitud rechazada', 'info');
      setIncoming(prev => prev.filter(i => i.from._id !== userId));
    } catch {
      toast.showToast('No se pudo rechazar', 'error');
    }
  }, [toast]);

  const removeFriend = useCallback(async (userId: string, friendName?: string) => {
    const ok = await toast.confirm(
      `¿Seguro que quieres eliminar a ${friendName || 'este amigo'} de tu lista de amigos?`,
      { okText: 'Sí, eliminar', cancelText: 'Cancelar' }
    );
    if (!ok) {
      toast.showToast('Operación cancelada', 'info');
      return;
    }
    try {
      await api.delete(`/users/${userId}/friends`);
      toast.showToast('Amigo eliminado', 'info');
      setFriends(prev => prev.filter(f => f._id !== userId));
    } catch {
      toast.showToast('No se pudo eliminar', 'error');
    }
  }, [toast]);

  const startChat = useCallback(async (friendId: string) => {
    try {
      const { data: conv } = await api.post(`/chats/with/${friendId}`);
      navigate(`/chat/${conv._id}`);
    } catch {
      toast.showToast('No se pudo iniciar el chat', 'error');
    }
  }, [navigate, toast]);

  const handleLogout = useCallback(async () => {
    const ok = await toast.confirm('¿Seguro que quieres cerrar sesión?', {
      okText: 'Sí, cerrar sesión',
      cancelText: 'Cancelar',
    });
    if (!ok) return;
    dispatch(logout());
    navigate('/login');
    toast.showToast('Sesión cerrada', 'info');
  }, [dispatch, navigate, toast]);

  const goProfile = useCallback(() => {
    if (!profile) return;
    navigate(`/u/${profile._id}`);
  }, [navigate, profile]);

  const openRecipe = useCallback((id: string) => navigate(`/recipes/${id}`), [navigate]);
  const editRecipe  = useCallback((id: string) => navigate(`/recipes/${id}/edit`), [navigate]);

  return {
    profile, myRecipes, saved, friends, incoming, backendBaseUrl,
    tab, setTab, loading,
    removeSaved, acceptReq, rejectReq, removeFriend, startChat,
    handleLogout, goProfile, openRecipe, editRecipe,
    reload: load,
  };
}
