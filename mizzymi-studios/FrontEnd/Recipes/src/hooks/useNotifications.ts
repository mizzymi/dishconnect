import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import { useChat, useToast } from "../components";
import type { NotificationItem as Noti } from "../types";

export function useNotifications() {
  const [items, setItems] = useState<Noti[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msgCount, setMsgCount] = useState(0); // mensajes de chat sin leer

  const toast = useToast();
  const navigate = useNavigate();
  const { on, off } = useChat(); // ← usamos la API de eventos del ChatProvider

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get("/notifications");
      setItems(res.data || []);
    } catch {
      toast.showToast("No se pudieron cargar las notificaciones", "error");
    }
  }, [toast]);

  const loadUnreadMsgs = useCallback(async () => {
    try {
      const { data } = await api.get("/chats/unread-count");
      setMsgCount(Number(data?.count || 0));
    } catch {
      // silencioso si no existe aún el endpoint
    }
  }, []);

  // primera carga + polling
  useEffect(() => {
    loadNotifications();
    loadUnreadMsgs();
    const t1 = setInterval(loadNotifications, 20000);
    const t2 = setInterval(loadUnreadMsgs, 20000);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, [loadNotifications, loadUnreadMsgs]);

  // eventos del chat → refrescar contador de mensajes no leídos
  useEffect(() => {
    const myId = localStorage.getItem("UserId");
    const handler = (msg: any) => {
      if (msg?.from && msg.from !== myId) loadUnreadMsgs();
    };
    on("message:new", handler);
    return () => off("message:new", handler);
  }, [on, off, loadUnreadMsgs]);

  const unread = useMemo(() => items.filter((i) => !i.isRead).length, [items]);
  const totalBadge = unread + msgCount;

  const delOne = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/notifications/${id}`);
        setItems((prev) => prev.filter((n) => n._id !== id));
        toast.showToast("Notificación eliminada", "success");
      } catch {
        toast.showToast("No se pudo borrar la notificación", "error");
      }
    },
    [toast]
  );

  const markReadOptimistic = (id: string, isRead: boolean) => {
    setItems((prev) => prev.map((i) => (i._id === id ? { ...i, isRead: true } : i)));
    return () => {
      // rollback
      setItems((prev) => prev.map((i) => (i._id === id ? { ...i, isRead } : i)));
    };
  };

  const openNotification = useCallback(
    async (n: Noti) => {
      const rollback = markReadOptimistic(n._id, n.isRead);
      try {
        await api.patch(`/notifications/${n._id}/read`);

        const fromId = typeof n.fromUser === "string" ? n.fromUser : n.fromUser?._id;

        switch (n.type) {
          case "comment":
            if (n.recipe?._id) {
              navigate(`/recipes/${n.recipe._id}#comments`);
              setOpen(false);
              return;
            }
            break;
          case "rating":
            if (n.recipe?._id) {
              navigate(`/recipes/${n.recipe._id}`);
              setOpen(false);
              return;
            }
            break;
          case "friend_request":
          case "friend_accept":
            if (fromId) {
              navigate(`/u/${fromId}`);
              setOpen(false);
              return;
            } else {
              navigate("/panel");
              setOpen(false);
              return;
            }
        }

        toast.showToast("No se encontró destino para esta notificación", "info");
      } catch {
        rollback(); // ← revertimos el cambio optimista
        toast.showToast("No se pudo abrir la notificación", "error");
      }
    },
    [navigate, toast]
  );

  const toggleOpen = useCallback(async () => {
    setOpen((v) => !v);
    // si estamos abriendo, refrescamos
    if (!open && !loading) {
      setLoading(true);
      await Promise.all([loadNotifications(), loadUnreadMsgs()]);
      setLoading(false);
    }
  }, [open, loading, loadNotifications, loadUnreadMsgs]);

  return {
    // state
    items,
    open,
    loading,
    msgCount,
    unread,
    totalBadge,
    // actions
    toggleOpen,
    openNotification,
    delOne,
  };
}
