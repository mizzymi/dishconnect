import React from "react";
import s from "./NotificationBell.module.css";
import type { NotificationItem as Noti } from "../../types";
import NotificationItem from "./NotificationItem";

type Props = {
  open: boolean;
  items: Noti[];
  loading: boolean;
  msgCount: number;
  onGoChats: () => void;
  onOpenNoti: (n: Noti) => void;
  onDeleteNoti: (id: string) => void;
};

const NotificationMenu: React.FC<Props> = ({
  open,
  items,
  loading,
  msgCount,
  onGoChats,
  onOpenNoti,
  onDeleteNoti,
}) => {
  if (!open) return null;

  return (
    <div className={s.menu} role="dialog" aria-label="Notificaciones">
      <div className={s.header}>
        <strong>Notificaciones</strong>
        {msgCount > 0 && (
          <span className={s.msgChip} onClick={onGoChats} title="Ir al chat">
            {msgCount} mensajes nuevos
          </span>
        )}
      </div>

      <div className={s.items}>
        {loading && <small className={s.loading}>Cargando…</small>}

        {items.map((n) => (
          <NotificationItem
            key={n._id}
            n={n}
            onOpen={onOpenNoti}
            onDelete={onDeleteNoti}
          />
        ))}

        {items.length === 0 && !loading && (
          <small className={s.empty}>No hay notificaciones.</small>
        )}
      </div>
    </div>
  );
};

export default NotificationMenu;
