// pages/ChatRoom.tsx
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';
import type { ChatMessage } from '../models/recipe';

// ----------------- Utils compartidos (sin hooks) -----------------
const extractId = (v: any): string => {
  if (!v) return '';
  if (typeof v === 'object') return String(v._id ?? v.id ?? v.userId ?? '').trim();
  return String(v).trim();
};

const getInitials = (name: string) =>
  String(name || '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const hashGradient = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue} 85% 72%), hsl(${(hue + 40) % 360} 85% 62%))`;
};

// Extra: detectar perfiles compartidos aunque no venga meta
// Admite: "@usuario — http(s)://host/u/<ObjectId>" o "/u/<id>" al final del texto
const parseSharedProfileFromText = (
  text: string
):
  | { userId: string; username: string; url: string }
  | null => {
  if (!text) return null;

  // Captura perezosa cualquier cosa entre '@' y el separador — o -
  // Nota: flag 'u' para Unicode; el username se trimea al final.
  const re = /@(.+?)\s*[—-]\s*(https?:\/\/[^\s]+\/u\/([0-9a-fA-F]{24}))/u;
  const m = text.match(re);
  if (m && m[1] && m[2] && m[3]) {
    const username = m[1].trim().replace(/^@+/, ''); // por si vino con @ extra
    return { username, url: m[2], userId: m[3] };
  }

  // Fallback: si solo viene la URL, sin @usuario
  const re2 = /(https?:\/\/[^\s]+\/u\/([0-9a-fA-F]{24}))/i;
  const m2 = text.match(re2);
  if (m2 && m2[1] && m2[2]) {
    // aquí no podemos deducir el username desde el texto
    // (ideal: que el mensaje traiga meta.share.username)
    return { username: '', url: m2[1], userId: m2[2] };
  }
  return null;
};

function Avatar({
  id,
  username,
  size = 36,
  ring = false,
}: {
  id: string;
  username: string;
  size?: number;
  ring?: boolean;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: hashGradient(id || username),
        display: 'grid',
        placeItems: 'center',
        color: 'white',
        fontWeight: 800,
        fontSize: Math.max(12, Math.round(size / 3)),
        border: ring ? '3px solid #ff6a00' : '0',
        boxShadow: '0 2px 8px rgba(0,0,0,.18)',
        overflow: 'hidden',
      }}
      aria-label={username}
      title={`@${username}`}
    >
      <span>{getInitials(username)}</span>
    </div>
  );
}

// Burbuja de mensaje: soporta tarjeta de perfil compartido
function MessageBubble({
  msg,
  isMine,
}: {
  msg: { text: string; meta?: any };
  isMine: boolean;
}) {
  // 1) Preferimos meta.share
  const share = msg.meta?.share;
  let data:
    | { userId: string; username: string; url?: string }
    | null = null;

  if (share?.type === 'profile' && share.userId && share.username) {
    data = { userId: String(share.userId), username: String(share.username) };
  } else {
    // 2) Si no hay meta, intentamos parsear el texto
    const parsed = parseSharedProfileFromText(msg.text);
    if (parsed) {
      data = { userId: parsed.userId, username: parsed.username, url: parsed.url };
    }
  }

  if (data) {
    const url = data.url ?? `/u/${data.userId}`;
    return (
      <div className={`bubble share ${isMine ? 'mine' : ''}`} style={{ padding: 8 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Avatar id={data.userId} username={data.username} size={36} />
          <div>
            <strong>@{data.username}</strong>
            <div>
              <a href={url} className="link">
                Ver perfil
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mensaje de texto normal
  return <div className={`bubble ${isMine ? 'mine' : ''}`}>{msg.text}</div>;
}

// ----------------- Hooks auxiliares -----------------
const useMyId = () => {
  const reduxUser = useSelector((s: any) => s.auth?.user);
  return useMemo(() => {
    const fromRedux = reduxUser?._id ?? reduxUser?.id ?? reduxUser?.userId ?? '';
    if (fromRedux) {
      const id = String(fromRedux).trim();
      localStorage.setItem('UserId', id);
      return id;
    }
    return (localStorage.getItem('UserId') ?? '').trim();
  }, [reduxUser]);
};

function useChatPresence(convId?: string) {
  const { socket, joinConversation } = useChat() as any;

  useEffect(() => {
    if (!convId) return;

    joinConversation(convId);

    const onVisibility = () => {
      if (!socket) return;
      if (document.visibilityState === 'hidden') socket.emit('presence:leave', convId);
      else if (socket.connected) socket.emit('presence:enter', convId);
    };
    const onBeforeUnload = () => socket?.emit('presence:leave', convId);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);

    if (socket?.connected) socket.emit('presence:enter', convId);
    else socket?.once?.('connect', () => socket.emit('presence:enter', convId));

    return () => {
      socket?.emit('presence:leave', convId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [convId, joinConversation, socket]);
}

// ----------------- Componente principal -----------------
export default function ChatRoom() {
  const { convId: convParam } = useParams<{ convId: string }>();
  const convId = (convParam ?? '').trim();

  const { socket, joinConversation, sendMessage, messagesByConv, setHistory } = useChat() as any;

  useChatPresence(convId || undefined);

  const msgs: ChatMessage[] = messagesByConv[convId] || [];
  const [text, setText] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  const listRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const autoStickRef = useRef(true);
  const didInitialScrollRef = useRef(false);

  const myId = useMyId();

  // --- Scroll helpers ---
  const scrollToBottom = (smooth = false) => {
    const el = endRef.current;
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'end' });
    } catch {
      const box = listRef.current;
      if (!box) return;
      box.scrollTop = box.scrollHeight;
    }
  };

  useEffect(() => {
    const rootEl = listRef.current;
    const sentinel = endRef.current;
    if (!rootEl || !sentinel) return;

    const io = new IntersectionObserver(
      (entries) => {
        autoStickRef.current = !!entries[0]?.isIntersecting;
      },
      { root: rootEl, threshold: 1 }
    );

    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    requestAnimationFrame(() => scrollToBottom(false));
  }, []);

  useEffect(() => {
    didInitialScrollRef.current = false;
  }, [convId]);

  useEffect(() => {
    if (!convId || loading || !msgs.length || didInitialScrollRef.current) return;
    requestAnimationFrame(() => {
      scrollToBottom(false);
      setTimeout(() => scrollToBottom(false), 0);
    });
    didInitialScrollRef.current = true;
  }, [convId, loading, msgs.length]);

  useEffect(() => {
    if (!msgs.length) return;
    const last = msgs.at(-1);
    const isMine = !!myId && extractId((last as any)?.from) === myId;

    if (isMine || autoStickRef.current) {
      requestAnimationFrame(() => {
        scrollToBottom(true);
        setTimeout(() => scrollToBottom(true), 0);
      });
    }
  }, [msgs.length, myId]);

  // Guards
  if (!convId) {
    return (
      <div className="chat mainlist">
        <p>Conversación no especificada.</p>
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="chat mainlist">
        <p>Conversación no encontrada.</p>
      </div>
    );
  }

  // Cargar historial
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    joinConversation(convId);

    (async () => {
      try {
        const { data } = await api.get(`/chats/${convId}/messages?limit=30`);
        if (cancelled) return;
        setHistory(convId, data || []);

        await new Promise<void>((r) => requestAnimationFrame(() => r()));
        scrollToBottom(false);
        setTimeout(() => scrollToBottom(false), 0);

        await api.patch(`/chats/${convId}/read`).catch(() => {});
        socket?.emit?.('conversation:read', { convId });
      } catch (e: any) {
        if (!cancelled) {
          if (e?.response?.status === 404) setNotFound(true);
          console.error('No se pudo cargar mensajes', e);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convId]);

  // Marcar leídos si llega mensaje de otro
  useEffect(() => {
    if (!convId) return;
    const last = msgs.at(-1) as any;
    if (!last) return;
    const lastFromId = extractId(last.from);
    if (lastFromId && myId && lastFromId !== myId) {
      api
        .patch(`/chats/${convId}/read`)
        .then(() => socket?.emit?.('conversation:read', { convId }))
        .catch(() => {});
    }
  }, [convId, msgs, myId, socket]);

  // Envío
  const doSend = (value: string) => {
    if (!value.trim() || !convId) return;
    sendMessage(convId, value.trim());
    setText('');
    requestAnimationFrame(() => {
      scrollToBottom(true);
      setTimeout(() => scrollToBottom(true), 0);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doSend(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      doSend(text);
    }
  };

  return (
    <div className="chat mainlist">
      {/* .chat { display:flex; flex-direction:column; height:100% } */}
      <div className="chat-messages" ref={listRef} /* overflow:auto; flex:1 */>
        {loading ? (
          <div className="loader" />
        ) : (
          msgs.map((m: ChatMessage) => {
            const isMine = !!myId && extractId((m as any).from) === myId;
            return (
              <div key={(m as any)._id} className={`msg ${isMine ? 'mine' : ''}`}>
                <MessageBubble msg={m as any} isMine={isMine} />
                <div className="time">{new Date((m as any).createdAt).toLocaleTimeString()}</div>
              </div>
            );
          })
        )}
        <div ref={endRef} style={{ height: 1 }} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={loading ? 'Cargando conversación…' : 'Escribe un mensaje…'}
          disabled={loading}
        />
        <button className="btn-chat btn-primary" type="submit" disabled={loading}>
          Enviar
        </button>
      </form>
    </div>
  );
}
