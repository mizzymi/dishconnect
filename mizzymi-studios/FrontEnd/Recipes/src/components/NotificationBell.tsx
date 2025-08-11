import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';
import { useNavigate } from 'react-router-dom';
import { useChat } from './ChatProvider';

type Noti = {
  _id: string;
  type: 'comment' | 'rating' | 'friend_request' | 'friend_accept';
  message: string;
  isRead: boolean;
  createdAt: string;
  recipe?: { _id: string; title: string };
  fromUser?: { _id: string; username?: string } | string;
};

export default function NotificationBell() {
  const [items, setItems] = useState<Noti[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msgCount, setMsgCount] = useState(0); // ← mensajes sin leer del chat

  const toast = useToast();
  const navigate = useNavigate();
  const chat = useChat?.();
  const socket = chat?.socket ?? null;

  const loadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data || []);
    } catch {
      toast.showToast('No se pudieron cargar las notificaciones', 'error');
    }
  };

  const loadUnreadMsgs = async () => {
    try {
      const { data } = await api.get('/chats/unread-count'); // requiere endpoint del backend
      setMsgCount(Number(data?.count || 0));
    } catch {
      // silencioso si aún no tienes el endpoint
    }
  };

  useEffect(() => {
    // primera carga + polling
    loadNotifications();
    loadUnreadMsgs();
    const t1 = setInterval(loadNotifications, 20000);
    const t2 = setInterval(loadUnreadMsgs, 20000);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    const myId = localStorage.getItem('UserId');

    // cada mensaje nuevo de OTRO usuario => refrescamos contador
    const onNew = (msg: any) => {
      if (msg?.from && msg.from !== myId) loadUnreadMsgs();
    };
    socket.on('message:new', onNew);

    // si implementas un evento cuando marcas leído, podrías decrementar aquí
    // socket.on('chat:read', loadUnreadMsgs);

    return () => {
      socket.off('message:new', onNew);
    };
  }, [socket]);

  const unread = items.filter(i => !i.isRead).length;
  const totalBadge = unread + msgCount;

  const delOne = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems(prev => prev.filter(n => n._id !== id));
      toast.showToast('Notificación eliminada', 'success');
    } catch {
      toast.showToast('No se pudo borrar la notificación', 'error');
    }
  };

  const openNotification = async (n: Noti) => {
    try {
      // optimista: marca leída
      setItems(prev => prev.map(i => (i._id === n._id ? { ...i, isRead: true } : i)));
      await api.patch(`/notifications/${n._id}/read`);

      const fromId = typeof n.fromUser === 'string' ? n.fromUser : n.fromUser?._id;

      switch (n.type) {
        case 'comment':
          if (n.recipe?._id) {
            navigate(`/recipes/${n.recipe._id}#comments`);
            setOpen(false);
            return;
          }
          break;
        case 'rating':
          if (n.recipe?._id) {
            navigate(`/recipes/${n.recipe._id}`);
            setOpen(false);
            return;
          }
          break;
        case 'friend_request':
        case 'friend_accept':
          if (fromId) {
            navigate(`/u/${fromId}`);
            setOpen(false);
            return;
          } else {
            navigate('/panel');
            setOpen(false);
            return;
          }
      }

      toast.showToast('No se encontró destino para esta notificación', 'info');
    } catch {
      // revert si falló el patch
      setItems(prev => prev.map(i => (i._id === n._id ? { ...i, isRead: n.isRead } : i)));
      toast.showToast('No se pudo abrir la notificación', 'error');
    }
  };

  return (
    <div className="notif">
      <button
        className="btn notif__btn"
        onClick={async () => {
          setOpen(v => !v);
          if (!open && !loading) {
            setLoading(true);
            await Promise.all([loadNotifications(), loadUnreadMsgs()]);
            setLoading(false);
          }
        }}
        aria-label="Notificaciones"
        title="Notificaciones"
      >
        <img src="/notification.png" />
        {totalBadge > 0 && <span className="notif__badge">{totalBadge}</span>}
      </button>

      {open && (
        <div className="notif__menu" role="dialog" aria-label="Notificaciones">
          <div className="notif__header" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong>Notificaciones</strong>
            {msgCount > 0 && (
              <span
                className="notif__msgchip"
                onClick={() => {
                  setOpen(false);
                  navigate('/chat'); // si tienes listado de chats. Ajusta si usas /chat/:convId
                }}
                title="Ir al chat"
              >
                {msgCount} mensajes nuevos
              </span>
            )}
          </div>

          <div className="notif__items">
            {loading && <small className="comment-meta">Cargando…</small>}
            {items.map(n => (
              <div
                key={n._id}
                className={`notif-item ${n.isRead ? 'is-read' : ''}`}
                onClick={() => openNotification(n)}
                style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {!n.isRead && <span className="notif-dot" />}
                  <div>
                    <div className="notif-item__time">{new Date(n.createdAt).toLocaleString()}</div>
                    <div>
                      {n.type === 'friend_request' && (
                        <>
                          Solicitud de <b>@{typeof n.fromUser !== 'string' ? n.fromUser?.username || 'usuario' : 'usuario'}</b>
                        </>
                      )}
                      {n.type === 'friend_accept' && (
                        <>
                          Aceptada por <b>@{typeof n.fromUser !== 'string' ? n.fromUser?.username || 'usuario' : 'usuario'}</b>
                        </>
                      )}
                      {(n.type === 'comment' || n.type === 'rating') && <>{n.message}</>}
                    </div>
                  </div>
                </div>
                <button
                  className="btn-trash"
                  aria-label="Borrar notificación"
                  title="Borrar"
                  onClick={(e) => {
                    e.stopPropagation();
                    delOne(n._id);
                  }}
                >
                  <img src="/trash.svg" />
                </button>
              </div>
            ))}
            {items.length === 0 && !loading && <small className="comment-meta">No hay notificaciones.</small>}
          </div>
        </div>
      )}
    </div>
  );
}
