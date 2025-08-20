import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useToast } from '../components/ToastProvider';

export type UserLite = { _id: string; username: string };

type UseShareRecipeOpts = {
  recipeId?: string;
  recipeTitle?: string;
};

export function useShareRecipe({ recipeId, recipeTitle }: UseShareRecipeOpts) {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [myFriends, setMyFriends] = useState<UserLite[]>([]);
  const [loadingMyFriends, setLoadingMyFriends] = useState(false);

  const [sharingBusy, setSharingBusy] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const toast = useToast();
  const navigate = useNavigate();

  const loadMyFriends = useCallback(async () => {
    setLoadingMyFriends(true);
    try {
      const { data } = await api.get('/users/me/friends');
      const list: UserLite[] = Array.isArray(data)
        ? data.map((u: any) => ({ _id: String(u._id), username: String(u.username) }))
        : [];
      setMyFriends(list);
    } catch {
      setMyFriends([]);
    } finally {
      setLoadingMyFriends(false);
    }
  }, []);

  useEffect(() => {
    if (!showShareMenu) return;
    void loadMyFriends();
  }, [showShareMenu, loadMyFriends]);

  const shareFriends = useMemo(
    () => myFriends.slice().sort((a, b) => a.username.localeCompare(b.username)),
    [myFriends]
  );

  const copyRecipeLink = useCallback(async () => {
    if (!recipeId) return;
    const url = `${window.location.origin}/recipes/${recipeId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.showToast('Enlace copiado al portapapeles', 'success');
      setShowShareMenu(false);
    } catch {
      toast.showToast('No se pudo copiar el enlace', 'error');
    }
  }, [recipeId, toast]);

  const sendRecipeToFriend = useCallback(
    async (friendId: string) => {
      if (!recipeId) return;
      if (sharingBusy) return;

      setSharingBusy(true);
      setSendingId(friendId);
      try {
        const { data: conv } = await api.post(`/chats/with/${friendId}`);
        const convId = String(conv?._id || '');
        const url = `${window.location.origin}/recipes/${recipeId}`;
        const text = `🍽️ ${recipeTitle || 'Receta'} — ${url}`;
        const meta = { share: { type: 'recipe', recipeId, title: recipeTitle || '' } };

        await api.post(`/chats/${convId}/messages`, { text, meta, recipeId });

        toast.showToast('Receta enviada ✅', 'success');
        navigate(`/chat/${convId}`);
      } catch {
        toast.showToast('No se pudo compartir la receta', 'error');
      } finally {
        setSharingBusy(false);
        setSendingId(null);
        setShowShareMenu(false);
      }
    },
    [recipeId, recipeTitle, sharingBusy, navigate, toast]
  );

  return {
    shareFriends,
    showShareMenu,
    setShowShareMenu,
    loadingMyFriends,
    sharingBusy,
    sendingId,
    copyRecipeLink,
    sendRecipeToFriend,
  };
}
