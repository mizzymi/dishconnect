import React from "react";
import type { NotificationItem as Noti } from "../../types";
import s from "./NotificationBell.module.css";

type Props = {
  n: Noti;
  onOpen: (n: Noti) => void;
  onDelete: (id: string) => void;
};

const NotificationItem: React.FC<Props> = ({ n, onOpen, onDelete }) => {
  const fromName =
    typeof n.fromUser !== "string" ? n.fromUser?.username || "usuario" : "usuario";

  return (
    <div
      className={`${s.item} ${n.isRead ? s.isRead : ""}`}
      onClick={() => onOpen(n)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen(n)}
    >
      <div className={s.left}>
        {!n.isRead && <span className={s.dot} />}
        <div>
          <div className={s.time}>{new Date(n.createdAt).toLocaleString()}</div>
          <div>
            {n.type === "friend_request" && (
              <>Solicitud de <b>@{fromName}</b></>
            )}
            {n.type === "friend_accept" && (
              <>Aceptada por <b>@{fromName}</b></>
            )}
            {(n.type === "comment" || n.type === "rating") && <>{n.message}</>}
          </div>
        </div>
      </div>

      <button
        className={s.trash}
        aria-label="Borrar notificación"
        title="Borrar"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(n._id);
        }}
      >
        <img src="/trash.svg" alt="Borrar" />
      </button>
    </div>
  );
};

export default NotificationItem;
