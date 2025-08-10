import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';
import { useNavigate } from 'react-router-dom';

type Noti = {
  _id: string;
  type: 'comment' | 'rating' | 'friend_request' | 'friend_accept';
  message: string;
  isRead: boolean;
  createdAt: string;
  recipe?: { _id: string; title: string };
  fromUser?: { _id: string; username?: string }; // <- añade esto (populate opcional)
};

export default function NotificationBell() {
  const [items, setItems] = useState<Noti[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const toast = useToast();

  const load = async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data || []);
    } catch (e) {
      toast.showToast('No se pudieron cargar las notificaciones', 'error');
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  const unread = items.filter(i => !i.isRead).length;

  const delOne = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems(prev => prev.filter(n => n._id !== id));
      toast.showToast('Notificación eliminada', 'success');
    } catch {
      toast.showToast('No se pudo borrar la notificación', 'error');
    }
  };

  const navigate = useNavigate();

  const openNotification = async (n: Noti) => {
    try {
      // optimista: marca leída en UI ya
      setItems(prev => prev.map(i => i._id === n._id ? { ...i, isRead: true } : i));
      await api.patch(`/notifications/${n._id}/read`);

      // resolver id de usuario si fromUser puede venir como string u objeto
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
            // si no vino el fromUser, manda al panel como fallback
            navigate('/panel');
            setOpen(false);
            return;
          }

        default:
          break;
      }

      // si llegamos aquí, no había destino claro
      toast.showToast('No se encontró destino para esta notificación', 'info');
    } catch (err) {
      // revert si falló el patch
      setItems(prev => prev.map(i => i._id === n._id ? { ...i, isRead: n.isRead } : i));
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
            await load();
            setLoading(false);
          }
        }}
        aria-label="Notificaciones"
        title="Notificaciones"
      >
        <img src="/notification.png" />
        {unread > 0 && <span className="notif__badge">{unread}</span>}
      </button>

      {open && (
        <div className="notif__menu" role="dialog" aria-label="Notificaciones">
          <div className="notif__header">
            <strong>Notificaciones</strong>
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
                      {n.type === 'friend_request' && <>Solicitud de <b>@{n.fromUser?.username || 'usuario'}</b></>}
                      {n.type === 'friend_accept' && <>Aceptada por <b>@{n.fromUser?.username || 'usuario'}</b></>}
                      {(n.type === 'comment' || n.type === 'rating') && <>{n.message}</>}
                    </div>
                  </div>
                </div>
                <button
                  className="btn-trash"
                  aria-label="Borrar notificación"
                  title="Borrar"
                  onClick={(e) => { e.stopPropagation(); delOne(n._id); }}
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
