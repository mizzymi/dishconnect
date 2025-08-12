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
  if (typeof v === 'object') {
    return String(v._id ?? v.id ?? v.userId ?? '').trim();
  }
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

export default function ChatRoom() {
  const { convId } = useParams();
  const { socket, joinConversation, sendMessage, messagesByConv, setHistory } = useChat();

  const msgs = messagesByConv[convId || ''] || [];
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const myId = useMyId();

  // Ref que indica si debemos "pegar" el scroll al fondo automáticamente
  const autoStickRef = useRef(true);

  const isNearBottom = () => {
    const el = listRef.current;
    if (!el) return true;
    // píxeles desde el fondo
    const delta = el.scrollHeight - el.scrollTop - el.clientHeight;
    return delta < 80; // umbral
  };

  const scrollToBottom = (smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  // Mantén autoStickRef actualizado según el scroll del usuario
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const onScroll = () => {
      autoStickRef.current = isNearBottom();
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    // set inicial
    autoStickRef.current = isNearBottom();

    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Al montar: asegura que arrancamos al fondo (tras el primer render)
  useLayoutEffect(() => {
    requestAnimationFrame(() => scrollToBottom(false));
  }, []);

  // Cuando cambia el número de mensajes: baja si es necesario
  useEffect(() => {
    if (!msgs.length) return;
    const last = msgs.at(-1);
    const isMine = !!myId && extractId(last?.from) === myId;

    // Si el último es mío, baja siempre; si no, solo si estamos cerca del fondo
    if (isMine || autoStickRef.current) {
      requestAnimationFrame(() => scrollToBottom(true));
    }
  }, [msgs.length, myId]);

  // Marcar como leídos al entrar
  useEffect(() => {
    if (!convId) return;
    api.patch(`/chats/${convId}/read`).catch(() => {});
  }, [convId]);

  // Marcar como leídos si entra un mensaje de otro
  useEffect(() => {
    if (!convId) return;
    const last = msgs.at(-1);
    if (!last) return;
    const lastFromId = extractId(last.from);
    if (lastFromId && myId && lastFromId !== myId) {
      api.patch(`/chats/${convId}/read`).catch(() => {});
    }
  }, [convId, msgs, myId]);

  // Unirse a la sala + cargar historial
  useEffect(() => {
    if (!convId) return;
    joinConversation(convId); // encola el join

    // si ya está conectado, fuerza el join ahora también
    if (socket?.connected) {
      socket.emit('conversation:join', convId);
    }

    (async () => {
      const { data } = await api.get(`/chats/${convId}/messages?limit=30`);
      setHistory(convId, data);
      // tras cargar historial, baja al fondo
      requestAnimationFrame(() => scrollToBottom(false));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convId]);

  // Si el socket se reconecta, vuelve a unirte a la sala actual
  useEffect(() => {
    if (!convId || !socket?.connected) return;
    socket.emit('conversation:join', convId);
  }, [socket?.id, convId, socket?.connected]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !convId) return;
    sendMessage(convId, text.trim());
    setText('');
    // al enviar, baja al fondo
    requestAnimationFrame(() => scrollToBottom(true));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!text.trim() || !convId) return;
      sendMessage(convId, text.trim());
      setText('');
      requestAnimationFrame(() => scrollToBottom(true));
    }
  };
  api.patch(`/chats/${convId}/read`)
  .then(() => socket?.emit('conversation:read', { convId }))
  .catch(() => {});
  return (
    <div className="chat mainlist">
      <div className="chat-messages" ref={listRef}>
        {msgs.map((m: ChatMessage) => {
          const isMine = myId && extractId(m.from) === myId;
          return (
            <div key={m._id} className={`msg ${isMine ? 'mine' : ''}`}>
              <div className="bubble">{m.text}</div>
              <div className="time">{new Date(m.createdAt).toLocaleTimeString()}</div>
            </div>
          );
        })}
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escribe un mensaje…"
        />
        <button className="btn-chat btn-primary" type="submit">
          Enviar
        </button>
      </form>
    </div>
  );
}
