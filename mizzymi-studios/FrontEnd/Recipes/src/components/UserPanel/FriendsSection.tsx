import type { Friend, IncomingReq } from '../../hooks/useUserPanel';
import s from './FriendsSection.module.css';
import btn from '../ui/Button.module.css';
import { useNavigate } from 'react-router-dom';
import Avatar from '../chat/Avatar'; // <-- mantiene el import

type Props = {
  incoming: IncomingReq[];
  friends: Friend[];
  onAccept: (userId: string) => void;
  onReject: (userId: string) => void;
  onStartChat: (userId: string) => void;
  onRemove: (userId: string, friendName?: string) => void;
  onOpenProfile?: (userId: string) => void;
};

export default function FriendsSection({
  incoming, friends, onAccept, onReject, onStartChat, onRemove, onOpenProfile,
}: Props) {
  const navigate = useNavigate();

  const openProfile = (id: string) => onOpenProfile ? onOpenProfile(id) : navigate(`/u/${id}`);

  return (
    <div className={s.wrap}>
      {/* Solicitudes */}
      <section className={s.card}>
        <h3 className={s.heading}>Solicitudes</h3>
        {incoming.length === 0 ? (
          <p className={s.muted}>No tienes solicitudes pendientes.</p>
        ) : (
          <ul className={s.gridCards}>
            {incoming.map(i => (
              <li key={i.from._id} className={s.itemCard}>
                <div className={s.top}>
                  <div className={s.avatarWrap}>
                    {/* ✅ props correctas */}
                    <Avatar id={i.from._id} username={i.from.username} size={64} ring />
                  </div>
                  <button className={s.username} onClick={() => openProfile(i.from._id)}>
                    @{i.from.username}
                  </button>
                  <span className={s.time}>{new Date(i.createdAt).toLocaleString()}</span>
                </div>

                <div className={s.actionsRow}>
                  <button className={`${btn.btn} ${btn.primary}`} onClick={() => onAccept(i.from._id)}>Aceptar</button>
                  <button className={`${btn.btn} ${btn.secondary}`} onClick={() => onReject(i.from._id)}>Rechazar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Amigos */}
      <section className={s.card}>
        <h3 className={s.heading}>Mis amigos</h3>
        {friends.length === 0 ? (
          <p className={s.muted}>Aún no tienes amigos.</p>
        ) : (
          <ul className={s.gridCards}>
            {friends.map(f => (
              <li key={f._id} className={s.itemCard}>
                <div className={s.top}>
                  <div className={s.avatarWrap}>
                    {/* ✅ props correctas */}
                    <Avatar id={f._id} username={f.username} size={64} ring />
                  </div>
                  <button className={s.username} onClick={() => openProfile(f._id)}>
                    @{f.username}
                  </button>
                </div>

                <div className={s.actionsRow}>
                  <button className={`${btn.btn} ${btn.secondary}`} onClick={() => onStartChat(f._id)}>Chatear</button>
                  <button className={`${btn.btn} ${btn.secondary}`} onClick={() => onRemove(f._id, f.username)}>Eliminar</button>
                  <button className={`${btn.btn} ${btn.primary}`} onClick={() => openProfile(f._id)}>Ver perfil</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
