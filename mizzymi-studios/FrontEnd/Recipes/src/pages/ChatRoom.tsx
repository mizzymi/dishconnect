// pages/ChatRoom.tsx
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';
import type { ChatMessage } from '../models/recipe';

// Extrae un ID de cualquier forma común
const extractId = (v: any): string => {
  if (!v) return '';
  if (typeof v === 'object') return String(v._id ?? v.id ?? v.userId ?? '').trim();
  return String(v).trim();
};

// Hook para obtener tu propio ID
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

// Presencia (compat con tu provider: usa socket si existe)
function useChatPresence(convId?: string) {
  const { socket, joinConversation } = useChat() as any;

  useEffect(() => {
    if (!convId) return;

    // Memoriza el join en el provider (re-join al reconectar)
    joinConversation(convId);

    // Entrar/salir según visibilidad
    const onVisibility = () => {
      if (!socket) return;
      if (document.visibilityState === 'hidden') socket.emit('presence:leave', convId);
      else if (socket.connected) socket.emit('presence:enter', convId);
    };
    const onBeforeUnload = () => socket?.emit('presence:leave', convId);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);

    // Asegura entrar cuando conecte por primera vez
    if (socket?.connected) socket.emit('presence:enter', convId);
    else socket?.once?.('connect', () => socket.emit('presence:enter', convId));

    return () => {
      socket?.emit('presence:leave', convId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [convId, joinConversation]);
}

export default function ChatRoom() {
  // Ruta: /chat/:convId  → convId = id de conversación
  const { convId: convParam } = useParams<{ convId: string }>();
  const convId = (convParam ?? '').trim();

  const { socket, joinConversation, sendMessage, messagesByConv, setHistory } = useChat() as any;

  // Presencia
  useChatPresence(convId || undefined);

  const msgs = messagesByConv[convId] || [];
  const [text, setText] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  const listRef = useRef<HTMLDivElement>(null); // contenedor con overflow
  const endRef = useRef<HTMLDivElement>(null);  // sentinel al final
  const autoStickRef = useRef(true);            // pegado al fondo
  const didInitialScrollRef = useRef(false);    // scroll inicial por conv

  const myId = useMyId();

  // --- SCROLL ROBUSTO: sentinel + scrollIntoView ---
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

  // Observa si estamos al fondo (root = listRef)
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

  // Al montar: primer empuje (por si hay caché previa)
  useLayoutEffect(() => {
    requestAnimationFrame(() => scrollToBottom(false));
  }, []);

  // Reset del flag al cambiar de conversación
  useEffect(() => {
    didInitialScrollRef.current = false;
  }, [convId]);

  // Auto-scroll inicial cuando ya hay DOM + mensajes
  useEffect(() => {
    if (!convId || loading || !msgs.length || didInitialScrollRef.current) return;
    requestAnimationFrame(() => {
      scrollToBottom(false);
      setTimeout(() => scrollToBottom(false), 0);
    });
    didInitialScrollRef.current = true;
  }, [convId, loading, msgs.length]);

  // Cuando cambia el número de mensajes: baja si procede
  useEffect(() => {
    if (!msgs.length) return;
    const last = msgs.at(-1);
    const isMine = !!myId && extractId(last?.from) === myId;

    if (isMine || autoStickRef.current) {
      requestAnimationFrame(() => {
        scrollToBottom(true);
        setTimeout(() => scrollToBottom(true), 0);
      });
    }
  }, [msgs.length, myId]);

  // Guards: convId y 404
  if (!convId) {
    return <div className="chat mainlist"><p>Conversación no especificada.</p></div>;
  }
  if (notFound) {
    return (
      <div className="chat mainlist">
        <p>Conversación no encontrada.</p>
      </div>
    );
  }

  // Cargar historial al entrar en convId
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    // Memoriza join en el provider
    joinConversation(convId);

    (async () => {
      try {
        const { data } = await api.get(`/chats/${convId}/messages?limit=30`);
        if (cancelled) return;
        setHistory(convId, data || []);

        // marca leídos tras pintar
        await new Promise<void>(r => requestAnimationFrame(() => r()));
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

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convId]);

  // Marcar como leídos si entra un mensaje de otro
  useEffect(() => {
    if (!convId) return;
    const last = msgs.at(-1);
    if (!last) return;
    const lastFromId = extractId(last.from);
    if (lastFromId && myId && lastFromId !== myId) {
      api.patch(`/chats/${convId}/read`)
        .then(() => socket?.emit?.('conversation:read', { convId }))
        .catch(() => {});
    }
  }, [convId, msgs, myId, socket]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !convId) return;
    sendMessage(convId, text.trim());
    setText('');
    requestAnimationFrame(() => {
      scrollToBottom(true);
      setTimeout(() => scrollToBottom(true), 0);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!text.trim() || !convId) return;
      sendMessage(convId, text.trim());
      setText('');
      requestAnimationFrame(() => {
        scrollToBottom(true);
        setTimeout(() => scrollToBottom(true), 0);
      });
    }
  };

  return (
    <div className="chat mainlist">
      {/* Importante en CSS: .chat { display:flex; flex-direction:column; height:100% } */}
      {/* y .chat-messages { flex:1; overflow:auto } */}
      <div className="chat-messages" ref={listRef}>
        {loading ? (
          <div className="loader" />
        ) : (
          msgs.map((m: ChatMessage) => {
            const isMine = myId && extractId(m.from) === myId;
            return (
              <div key={m._id} className={`msg ${isMine ? 'mine' : ''}`}>
                <div className="bubble">{m.text}</div>
                <div className="time">{new Date(m.createdAt).toLocaleTimeString()}</div>
              </div>
            );
          })
        )}
        {/* Sentinel al final de la lista */}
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
