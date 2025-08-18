import React from "react";
import { Link } from "react-router-dom";
import type { ConvWithOther, UserLite } from "../../hooks/useChatList";
import s from "./ChatList.module.css";
import Avatar from "../chat/Avatar";

type Props = {
  loading: boolean;
  recentConvs: ConvWithOther[];
  unreadByConv: Record<string, number>;
  friends: UserLite[];
  onStartChat: (friendId: string) => void;
};

const ChatListView: React.FC<Props> = ({ loading, recentConvs, unreadByConv, friends, onStartChat }) => {
  if (loading) {
    return (
      <div className={s.chatList}>
        <h2>Mis chats</h2>
        <div className={s.loader} />
      </div>
    );
  }

  return (
    <div className={`${s.chatList} mainlist`}>
      <h2>Mis chats</h2>

      {/* Recientes */}
      <section>
        <h3>Recientes</h3>
        {recentConvs.length === 0 ? (
          <p className={s.muted}>No tienes conversaciones recientes</p>
        ) : (
          <ul className={s.list}>
            {recentConvs.map(c => {
              const other = c.otherSafe!;
              const cid = String((c as any)._id);
              const unread = unreadByConv[cid] ?? 0;

              return (
                <li key={cid} className={`${s.item} ${unread > 0 ? s.isUnread : ""}`}>
                  <Link to={`/chat/${cid}`} className={s.linkItem}>
                    <div className={s.text}>
                      <strong className={unread > 0 ? s.bold : ""}>
                        {other?.username || "Usuario desconocido"}
                      </strong>
                      <span className={unread > 0 ? s.bold : ""}>
                        {c.lastMessage?.text
                          ? `${c.lastMessage.text} — ${new Date(c.lastMessage.at!).toLocaleString()}`
                          : "Sin mensajes"}
                      </span>
                    </div>
                    {unread > 0 && <span className={s.badgeUnread}>{unread}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Amigos */}
      <section className={s.sectionFriends}>
        <h3>Amigos</h3>
        {friends.length === 0 ? (
          <p className={s.muted}>No hay amigos sin chat</p>
        ) : (
          <ul className={s.list}>
            {friends.map(f => (
              <li key={f._id} className={s.item}>
                <button
                  className={s.btnLinkLike}
                  onClick={() => onStartChat(f._id)}
                  title="Iniciar conversación"
                >
                  <div className={s.text}>
                    <div className={s.flex}>
                      <Avatar id={f._id} username={f.username} size={40} />
                      <strong>{f.username}</strong>
                    </div>
                    <span>Iniciar chat</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default ChatListView;