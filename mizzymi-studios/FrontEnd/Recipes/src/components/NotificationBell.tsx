import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';
import { useNavigate } from 'react-router-dom';

type Noti = {
  _id: string;
  type: 'comment' | 'rating';
  message: string;
  isRead: boolean;
  createdAt: string;
  recipe?: { _id: string; title: string };
};

function ConfirmModal({
  open,
  title = 'Confirmar acción',
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel
}: {
  open: boolean;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <h4>{title}</h4>
        <p>{message}</p>
        <div className="actions">
          <button className="btn btn-secondary" onClick={onCancel}>{cancelText}</button>
          <button className="btn btn-primary" onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

export default function NotificationBell() {
  const [items, setItems] = useState<Noti[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [confirmState, setConfirmState] = useState<null | { mode: 'read' | 'all'; id?: string }>(null);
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

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      await load();
      toast.showToast('Notificaciones marcadas como leídas', 'success');
    } catch {
      toast.showToast('No se pudieron marcar como leídas', 'error');
    }
  };

  const delOne = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems(prev => prev.filter(n => n._id !== id));
      toast.showToast('Notificación eliminada', 'success');
    } catch {
      toast.showToast('No se pudo borrar la notificación', 'error');
    }
  };

  const delRead = async () => {
    try {
      await api.delete('/notifications/read');
      await load();
      toast.showToast('Leídas eliminadas', 'success');
    } catch {
      toast.showToast('No se pudieron borrar las leídas', 'error');
    }
  };

  const delAll = async () => {
    try {
      await api.delete('/notifications');
      setItems([]);
      toast.showToast('Todas las notificaciones eliminadas', 'success');
    } catch {
      toast.showToast('No se pudieron borrar todas', 'error');
    }
  };

  const navigate = useNavigate();

  const openNotification = async (n: Noti) => {
    try {
      await api.patch(`/notifications/${n._id}/read`);
      setItems(prev =>
        prev.map(item => item._id === n._id ? { ...item, isRead: true } : item)
      );

      if (n.type === 'comment' && n.recipe?._id) {
        navigate(`/recipes/${n.recipe._id}`);
      }
      // Aquí puedes añadir más casos según el tipo de notificación
    } catch (err) {
      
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
        <img src="/icons/notification.png"/>
        {unread > 0 && <span className="notif__badge">{unread}</span>}
      </button>

      {open && (
        <div className="notif__menu" role="dialog" aria-label="Notificaciones">
          <div className="notif__header">
            <strong>Notificaciones</strong>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost" onClick={markAll} title="Marcar todas como leídas">Marcar leídas</button>
              <button
                className="btn btn-ghost"
                onClick={() => setConfirmState({ mode: 'read' })}
                title="Borrar leídas"
              >
                Borrar leídas
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => setConfirmState({ mode: 'all' })}
                title="Vaciar todo"
              >
                Vaciar
              </button>
            </div>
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
                <div>
                  <div className="notif-item__time">{new Date(n.createdAt).toLocaleString()}</div>
                  <div>{n.message}</div>
                </div>
                <button
                  className="btn-trash btn-ghost"
                  aria-label="Borrar notificación"
                  title="Borrar"
                  onClick={(e) => { e.stopPropagation(); delOne(n._id); }}
                >
                  🗑
                </button>
              </div>
            ))}
            {items.length === 0 && !loading && <small className="comment-meta">No hay notificaciones.</small>}
          </div>
        </div>
      )}

      {/* Modal de confirmación */}
      <ConfirmModal
        open={!!confirmState}
        title={confirmState?.mode === 'all' ? 'Vaciar notificaciones' : 'Borrar leídas'}
        message={
          confirmState?.mode === 'all'
            ? '¿Vaciar todas las notificaciones? Esta acción no se puede deshacer.'
            : '¿Borrar todas las notificaciones leídas?'
        }
        confirmText="Confirmar"
        cancelText="Cancelar"
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (confirmState?.mode === 'all') await delAll();
          else await delRead();
          setConfirmState(null);
        }}
      />
    </div>
  );
}
