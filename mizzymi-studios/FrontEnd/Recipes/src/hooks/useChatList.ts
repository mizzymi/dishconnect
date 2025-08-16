import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useChat } from "../components/";

export type UserLite = { _id: string; username: string };
export type OtherUser = { _id: string; username?: string | null };
export type LastMsg = { text: string; at: string; from?: string };

export type Conv = {
  _id: string;
  other?: OtherUser | null;
  members?: (string | { _id: string })[];
  lastMessage?: LastMsg | null;
  updatedAt?: string;
};

export type ConvWithOther = Conv & {
  otherSafe: OtherUser | null;
  sortAt: number;
};

const extractId = (v: any) =>
  (typeof v === "object" ? String(v?._id || "") : String(v || "")).trim();

export function useChatList() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [friends, setFriends] = useState<UserLite[]>([]);
  const [unreadByConv, setUnreadByConv] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const myId = (localStorage.getItem("UserId") ?? "").trim();
  const { on, off } = useChat();

  // Carga conversaciones, amigos y mapa de no leídos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [chatsRes, friendsRes] = await Promise.all([
          api.get("/chats"),
          api.get("/users/me/friends"),
        ]);
        if (!mounted) return;

        setConvs((chatsRes.data || []).map((c: any) => ({ ...c, _id: String(c._id) })));
        setFriends(friendsRes.data || []);

        try {
          const unreadRes = await api.get("/chats/unread-map");
          if (mounted) setUnreadByConv(unreadRes.data || {});
        } catch {
          // si no existe el endpoint, ignoramos
        }
      } catch (e) {
        // opcional: mostrar toast si quieres
        console.error("Error cargando chats/amigos", e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Helper para actualizar preview/orden en tiempo real
  const bump = useCallback((convId: string, text: string, at: string) => {
    setConvs(prev => {
      const idx = prev.findIndex(c => String(c._id) === String(convId));
      if (idx === -1) return prev;
      const updated: Conv = {
        ...prev[idx],
        lastMessage: { ...(prev[idx].lastMessage || {}), text, at },
        updatedAt: at,
      };
      const next = [...prev];
      next[idx] = updated;
      next.sort((a, b) => {
        const aAt = new Date(a.lastMessage?.at || a.updatedAt || 0).getTime();
        const bAt = new Date(b.lastMessage?.at || b.updatedAt || 0).getTime();
        return bAt - aAt;
      });
      return next;
    });
  }, []);

  // Realtime con `useChat().on/off`
  useEffect(() => {
    // Servidor: { convId, lastMessage: { text, at, from } }
    const onConvUpdated = (p: { convId: string; lastMessage: LastMsg }) => {
      const cid = String(p.convId);
      const last = p.lastMessage || ({} as LastMsg);
      const at = last.at || new Date().toISOString();
      bump(cid, last.text || "", at);
      const fromId = last.from ? String(last.from) : "";
      if (fromId && fromId !== myId) {
        setUnreadByConv(prev => ({ ...prev, [cid]: (prev[cid] || 0) + 1 }));
      }
    };

    // Servidor: message:new { conv, from, text, createdAt }
    const onMessageNew = (msg: any) => {
      const cid = String(typeof msg.conv === "object" ? msg.conv?._id : msg.conv);
      const at = msg.createdAt || new Date().toISOString();
      const txt = msg.text || "";
      const fromId = String(typeof msg.from === "object" ? msg.from?._id : msg.from || "");
      bump(cid, txt, at);
      if (fromId && fromId !== myId) {
        setUnreadByConv(prev => ({ ...prev, [cid]: (prev[cid] || 0) + 1 }));
      }
    };

    const onConvRead = ({ convId }: { convId: string }) => {
      const cid = String(convId);
      setUnreadByConv(prev => ({ ...prev, [cid]: 0 }));
    };

    on("conversation:updated", onConvUpdated);
    on("message:new", onMessageNew);
    on("conversation:read", onConvRead);

    return () => {
      off("conversation:updated", onConvUpdated);
      off("message:new", onMessageNew);
      off("conversation:read", onConvRead);
    };
  }, [on, off, bump, myId]);

  // Normaliza: obtiene el "otro usuario"
  const convsWithOther: ConvWithOther[] = useMemo(() => {
    return (convs || []).map(c => {
      let otherSafe: OtherUser | null = c.other ?? null;
      if (!otherSafe && c.members && c.members.length) {
        const ids = c.members.map(extractId).filter(Boolean);
        const otherId = ids.find(id => id !== myId) || ids[0] || "";
        otherSafe = otherId ? { _id: otherId, username: null } : null;
      }
      const atStr = c.lastMessage?.at || c.updatedAt || "";
      const sortAt = atStr ? new Date(atStr).getTime() : 0;
      return { ...c, otherSafe, sortAt };
    });
  }, [convs, myId]);

  // Recientes ordenados
  const recentConvs = useMemo(() => {
    return [...convsWithOther]
      .filter(c => !!c.otherSafe?._id)
      .sort((a, b) => b.sortAt - a.sortAt);
  }, [convsWithOther]);

  // Amigos sin chat
  const friendsWithoutChat = useMemo(() => {
    const inChat = new Set(recentConvs.map(c => c.otherSafe?._id).filter(Boolean) as string[]);
    return (friends || []).filter(f => f._id !== myId && !inChat.has(f._id));
  }, [friends, recentConvs, myId]);

  const startChatWith = useCallback(async (friendId: string) => {
    const { data } = await api.post(`/chats/with/${friendId}`);
    return String(data._id);
  }, []);

  return {
    loading,
    recentConvs,
    friendsWithoutChat,
    unreadByConv,
    startChatWith,
  };
}
