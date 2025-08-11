import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';

type UserLite = { _id: string; username: string };
type OtherUser = { _id: string; username?: string | null };
type LastMsg = { text: string; at: string };
type Conv = {
  _id: string;
  other?: OtherUser | null;
  members?: (string | { _id: string })[];
  lastMessage?: LastMsg | null;
  updatedAt?: string;
};

const extractId = (v: any) => (typeof v === 'object' ? String(v?._id || '') : String(v || ''));

export default function ChatList() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [friends, setFriends] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const myId = (localStorage.getItem('UserId') ?? '').trim();

  // socket
  const { socket } = useChat();

  // Carga conversaciones y amigos en paralelo
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [chatsRes, friendsRes] = await Promise.all([
          api.get('/chats'),
          api.get('/users/me/friends'),
        ]);
        if (!mounted) return;
        setConvs(chatsRes.data || []);
        setFriends(friendsRes.data || []);
      } catch (e) {
        console.error('Error cargando chats/amigos', e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // 🔴 Actualiza lista en tiempo real cuando llega un mensaje
  useEffect(() => {
    if (!socket) return;

    // server emite: { convId, lastMessage, at }
    const onConvUpdated = (p: { convId: string; lastMessage: string; at: string }) => {
      setConvs(prev => {
        const idx = prev.findIndex(c => c._id === p.convId);
        if (idx === -1) return prev; // si no está, puedes refetch si quieres
        const updated: Conv = {
          ...prev[idx],
          lastMessage: { text: p.lastMessage, at: p.at },
          updatedAt: p.at,
        };
        const next = [...prev];
        next[idx] = updated;
        // resort por fecha
        next.sort((a, b) => {
          const aAt = new Date(a.lastMessage?.at || a.updatedAt || 0).getTime();
          const bAt = new Date(b.lastMessage?.at || b.updatedAt || 0).getTime();
          return bAt - aAt;
        });
        return next;
      });
    };

    // fallback: si solo recibes message:new
    const onMessageNew = (msg: any) => {
      const convId = String(typeof msg.conv === 'object' ? msg.conv?._id : msg.conv);
      const at = msg.createdAt || new Date().toISOString();
      const text = msg.text || '';
      onConvUpdated({ convId, lastMessage: text, at });
    };

    socket.on('conversation:updated', onConvUpdated);
    socket.on('message:new', onMessageNew);
    return () => {
      socket.off('conversation:updated', onConvUpdated);
      socket.off('message:new', onMessageNew);
    };
  }, [socket]);

  // Normaliza: obtiene el "otro usuario" aunque el backend no lo haya incluido como 'other'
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
      navigate(`/chats/${data._id}`); // 👈 plural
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
    <div className="chat-list">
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
              return (
                <li key={c._id} className="chat-list-item">
                  <Link to={`/chats/${c._id}`} className="notextdec">
                    <div className="chat-list-text">
                      <strong>{other?.username || 'Usuario desconocido'}</strong>
                      <br />
                      {c.lastMessage?.text ? (
                        <span>
                          {c.lastMessage.text} — {new Date(c.lastMessage.at!).toLocaleString()}
                        </span>
                      ) : (
                        <em>Sin mensajes</em>
                      )}
                    </div>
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