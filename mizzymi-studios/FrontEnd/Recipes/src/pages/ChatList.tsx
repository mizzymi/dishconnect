import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';

type UserLite = { _id: string; username: string };
type OtherUser = { _id: string; username?: string | null };
type LastMsg = { text: string; at: string; from?: string };
type Conv = {
  _id: string;
  other?: OtherUser | null;
  members?: (string | { _id: string })[];
  lastMessage?: LastMsg | null;
  updatedAt?: string;
};

const extractId = (v: any) =>
  (typeof v === 'object' ? String(v?._id || '') : String(v || '')).trim();

export default function ChatList() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [friends, setFriends] = useState<UserLite[]>([]);
  const [unreadByConv, setUnreadByConv] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const myId = (localStorage.getItem('UserId') ?? '').trim();

  // socket del provider
  const { socket } = useChat() as any;
  const socketId = socket?.id; // cambia en cada reconexión

  // Carga conversaciones, amigos y mapa de no leídos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [chatsRes, friendsRes] = await Promise.all([
          api.get('/chats'),
          api.get('/users/me/friends'),
        ]);
        if (!mounted) return;

        setConvs((chatsRes.data || []).map((c: any) => ({ ...c, _id: String(c._id) })));
        setFriends(friendsRes.data || []);

        // unread-map (si existe)
        try {
          const unreadRes = await api.get('/chats/unread-map');
          if (mounted) setUnreadByConv(unreadRes.data || {});
        } catch {
          // opcional: ignorar si no existe
        }
      } catch (e) {
        console.error('Error cargando chats/amigos', e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Realtime: preview/orden + contadores
  useEffect(() => {
    if (!socket) return;

    const bump = (convId: string, text: string, at: string) => {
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
    };

    // Servidor: { convId, lastMessage: { text, at, from } }
    const onConvUpdated = (p: { convId: string; lastMessage: LastMsg }) => {
      const cid = String(p.convId);
      const last = p.lastMessage || ({} as LastMsg);
      bump(cid, last.text || '', last.at || new Date().toISOString());
      const fromId = last.from ? String(last.from) : '';
      if (fromId && fromId !== myId) {
        setUnreadByConv(prev => ({ ...prev, [cid]: (prev[cid] || 0) + 1 }));
      }
    };

    // Servidor: message:new { conv, from, text, createdAt }
    const onMessageNew = (msg: any) => {
      const cid = String(typeof msg.conv === 'object' ? msg.conv?._id : msg.conv);
      const at = msg.createdAt || new Date().toISOString();
      const txt = msg.text || '';
      const fromId = String(typeof msg.from === 'object' ? msg.from?._id : msg.from || '');
      bump(cid, txt, at);
      if (fromId && fromId !== myId) {
        setUnreadByConv(prev => ({ ...prev, [cid]: (prev[cid] || 0) + 1 }));
      }
    };

    const onConvRead = ({ convId }: { convId: string }) => {
      const cid = String(convId);
      setUnreadByConv(prev => ({ ...prev, [cid]: 0 }));
    };

    socket.on('conversation:updated', onConvUpdated);
    socket.on('message:new', onMessageNew);
    socket.on('conversation:read', onConvRead);

    return () => {
      socket.off('conversation:updated', onConvUpdated);
      socket.off('message:new', onMessageNew);
      socket.off('conversation:read', onConvRead);
    };
  }, [socketId, myId, socket]); // 👈 reengancha listeners al reconectar

  // Normaliza: obtiene el "otro usuario"
  const convsWithOther: Array<Conv & { otherSafe: OtherUser | null; sortAt: number }> = useMemo(() => {
    return (convs || []).map(c => {
      let otherSafe: OtherUser | null = c.other ?? null;
      if (!otherSafe && c.members && c.members.length) {
        const ids = c.members.map(extractId).filter(Boolean);
        const otherId = ids.find(id => id !== myId) || ids[0] || '';
        otherSafe = otherId ? { _id: otherId, username: null } : null;
      }
      const atStr = c.lastMessage?.at || c.updatedAt || '';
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

  const handleStartChat = async (friendId: string) => {
    try {
      const { data } = await api.post(`/chats/with/${friendId}`);
      navigate(`/chat/${data._id}`);
    } catch (e) {
      console.error('No se pudo crear/abrir la conversación', e);
    }
  };

  if (loading) {
    return (
      <div className="chat-list">
        <h2>Mis chats</h2>
        <div className="loader" />
      </div>
    );
  }

  return (
    <div className="chat-list mainlist">
      <h2>Mis chats</h2>

      {/* Recientes */}
      <section>
        <h3>Recientes</h3>
        {recentConvs.length === 0 ? (
          <p>No tienes conversaciones recientes</p>
        ) : (
          <ul>
            {recentConvs.map(c => {
              const other = c.otherSafe!;
              const cid = String((c as any)._id);
              const unread = unreadByConv[cid] ?? 0;

              return (
                <li key={cid} className={`chat-list-item ${unread > 0 ? 'is-unread' : ''}`}>
                  {/* aquí mantienes /chat/:convId como querías */}
                  <Link to={`/chat/${cid}`} className="notextdec">
                    <div className="chat-list-text">
                      <strong className={unread > 0 ? 'bold' : ''}>
                        {other?.username || 'Usuario desconocido'}
                      </strong>
                      <br />
                      {c.lastMessage?.text ? (
                        <span className={unread > 0 ? 'bold' : ''}>
                          {c.lastMessage.text} — {new Date(c.lastMessage.at!).toLocaleString()}
                        </span>
                      ) : (
                        <em>Sin mensajes</em>
                      )}
                    </div>
                    {unread > 0 && <span className="badge badge-unread">{unread}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Amigos */}
      <section style={{ marginTop: 24 }}>
        <h3>Amigos</h3>
        {friendsWithoutChat.length === 0 ? (
          <p>No hay amigos sin chat</p>
        ) : (
          <ul>
            {friendsWithoutChat.map(f => (
              <li key={f._id} className="chat-list-item">
                <button
                  className="btn-link-like"
                  onClick={() => handleStartChat(f._id)}
                  title="Iniciar conversación"
                >
                  <div className="chat-list-text">
                    <strong>{f.username}</strong>
                    <br />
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
}
