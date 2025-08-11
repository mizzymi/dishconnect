// pages/ChatList.tsx
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

type UserLite = { _id: string; username: string };
type OtherUser = { _id: string; username?: string | null };
type LastMsg = { text: string; at: string };
type Conv = { _id: string; other?: OtherUser | null; members?: (string | {_id:string})[]; lastMessage?: LastMsg | null; updatedAt?: string };

const extractId = (v: any) => (typeof v === 'object' ? String(v?._id || '') : String(v || ''));

export default function ChatList() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [friends, setFriends] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const myId = (localStorage.getItem('UserId') ?? '').trim();

  // Carga conversaciones y amigos en paralelo
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [chatsRes, friendsRes] = await Promise.all([
          api.get('/chats'),
          api.get('/users/me/friends'), // <-- ajusta si tu endpoint es otro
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

  // Recientes: conversaciones ordenadas por último mensaje/updatedAt desc
  const recentConvs = useMemo(() => {
    return [...convsWithOther]
      .filter(c => !!c.otherSafe?._id)
      .sort((a, b) => b.sortAt - a.sortAt);
  }, [convsWithOther]);

  // Amigos sin chat: amigos cuyo _id no aparece en los recientes
  const friendsWithoutChat = useMemo(() => {
    const inChat = new Set(recentConvs.map(c => c.otherSafe?._id).filter(Boolean) as string[]);
    return (friends || []).filter(f => f._id !== myId && !inChat.has(f._id));
  }, [friends, recentConvs, myId]);

  const handleStartChat = async (friendId: string) => {
    try {
      // Tu backend ya tenía esta ruta en mensajes previos
      const { data } = await api.post(`/chats/with/${friendId}`);
      navigate(`/chat/${data._id}`);
    } catch (e) {
      console.error('No se pudo crear/abrir la conversación', e);
    }
  };

  if (loading) return <div className="chat-list"><h2>Mis chats</h2><div className='loader'></div></div>;

  return (
    <div className="chat-list">
      <h2>Mis chats</h2>

      {/* Sección: Recientes */}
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
                  <Link to={`/chat/${c._id}`} className='notextdec'>
                    <div className="chat-list-text">
                      <strong>{other?.username || 'Usuario desconocido'}</strong>
                      <br />
                      {c.lastMessage?.text ? (
                        <span>
                          {c.lastMessage.text} —{' '}
                          {new Date(c.lastMessage.at!).toLocaleString()}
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

      {/* Sección: Amigos */}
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
