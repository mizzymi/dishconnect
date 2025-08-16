import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';

export type PublicUser = { _id: string; username: string; email?: string };
export type RecipeLite = {
  _id: string; title: string; description?: string; imageUrl?: string; avgRating?: number; createdAt?: string;
};
export type UserLite = { _id: string; username: string };

export type TabKey = 'recipes' | 'likes' | 'friends';

export function usePublicProfile(id?: string) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [recipes, setRecipes] = useState<RecipeLite[]>([]);
  const [liked, setLiked] = useState<RecipeLite[]>([]);
  const [friends, setFriends] = useState<UserLite[]>([]);
  const [myFriends, setMyFriends] = useState<UserLite[]>([]);

  const [tab, setTab] = useState<TabKey>('recipes');

  const [loading, setLoading] = useState(true);
  const [loadingLikes, setLoadingLikes] = useState(true);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [loadingMyFriends, setLoadingMyFriends] = useState(true);

  const [showShareMenu, setShowShareMenu] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const toast = useToast();
  const navigate = useNavigate();

  const backendBaseUrl = useMemo(() => 'https://backendrecipes.reimii.com', []);
  const isObjectId = (v: string) => /^[0-9a-fA-F]{24}$/.test(v);

  const basePath = useMemo(() => {
    if (!id) return null;
    return isObjectId(id) ? `/users/${id}` : `/users/${encodeURIComponent(id)}`;
  }, [id]);

  const load = useCallback(async () => {
    if (!basePath) return;
    setLoading(true);
    try {
      const [u, r] = await Promise.all([
        api.get(`${basePath}/public`),
        api.get(`${basePath}/recipes`),
      ]);
      setUser(u.data);
      setRecipes(Array.isArray(r.data) ? r.data : []);
    } catch {
      toast.showToast('No se pudo cargar el perfil', 'error');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [basePath, navigate, toast]);

  const loadLikes = useCallback(async () => {
    if (!basePath) return;
    setLoadingLikes(true);
    try {
      const res = await api.get(`${basePath}/likes`);
      setLiked(res.data || []);
    } catch {
      setLiked([]);
    } finally {
      setLoadingLikes(false);
    }
  }, [basePath]);

  const loadFriends = useCallback(async () => {
    if (!basePath) return;
    setLoadingFriends(true);
    try {
      const res = await api.get(`${basePath}/friends`);
      setFriends(res.data || []);
    } catch {
      setFriends([]);
    } finally {
      setLoadingFriends(false);
    }
  }, [basePath]);

  const loadMyFriends = useCallback(async () => {
    setLoadingMyFriends(true);
    try {
      const res = await api.get('/users/me/friends');
      setMyFriends(res.data || []);
    } catch {
      setMyFriends([]);
    } finally {
      setLoadingMyFriends(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadLikes(); }, [loadLikes]);
  useEffect(() => { void loadFriends(); }, [loadFriends]);
  useEffect(() => { void loadMyFriends(); }, [loadMyFriends]);

  const copyProfileLink = useCallback(async (uid: string) => {
    const url = `${window.location.origin}/u/${uid}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.showToast('Enlace copiado al portapapeles', 'success');
      setShowShareMenu(false);
    } catch {
      toast.showToast('No se pudo copiar el enlace', 'error');
    }
  }, [toast]);

  const sendShareToFriend = useCallback(async (friendId: string, target: PublicUser) => {
    if (sharingBusy) return;
    setSharingBusy(true);
    setSendingId(friendId);
    try {
      const { data: conv } = await api.post(`/chats/with/${friendId}`);
      const convId = String(conv?._id || '');
      const url = `${window.location.origin}/u/${target._id}`;
      const text = `@${target.username} — ${url}`;
      const meta = { share: { type: 'profile', userId: target._id, username: target.username } };
      await api.post(`/chats/${convId}/messages`, { text, meta });
      toast.showToast('Perfil enviado ✅', 'success');
      navigate(`/chat/${convId}`);
    } catch {
      toast.showToast('No se pudo compartir el perfil', 'error');
    } finally {
      setSharingBusy(false);
      setSendingId(null);
      setShowShareMenu(false);
    }
  }, [navigate, sharingBusy, toast]);

  const openRecipe = useCallback((rid: string) => navigate(`/recipes/${rid}`), [navigate]);
  const openUser = useCallback((uid: string) => navigate(`/u/${uid}`), [navigate]);

  const shareFriends = useMemo(
    () => myFriends.slice().sort((a, b) => a.username.localeCompare(b.username)),
    [myFriends]
  );

  return {
    // datos
    user, recipes, liked, friends, myFriends, shareFriends,
    // states
    loading, loadingLikes, loadingFriends, loadingMyFriends,
    tab, setTab, showShareMenu, setShowShareMenu,
    sharingBusy, sendingId,
    // helpers
    backendBaseUrl,
    // acciones
    copyProfileLink, sendShareToFriend, openRecipe, openUser,
  };
}
