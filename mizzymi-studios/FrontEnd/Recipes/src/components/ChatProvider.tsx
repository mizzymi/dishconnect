import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ChatMessage } from '../models/recipe';
import api from '../api/axios';

type TypingPayload = { convId: string; userId: string; typing: boolean };

const ChatCtx = createContext(null as any);
export const useChat = () => useContext(ChatCtx);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, string[]>>({});
  const joined = useRef<Set<string>>(new Set());

  useEffect(() => {
    const token = localStorage.getItem('token') || '';

    // IMPORTANTE: adapta 'path' o namespace si tu servidor no usa el por defecto.
    const s = io('https://backendrecipes.reimii.com', {
      // Si tu servidor usa namespace, por ej. '/chat', haz: io('https://.../chat', {...})
      path: '/socket.io',                 // default, cámbialo si tu server usa otro
      transports: ['websocket'],          // fuerza websocket (evita CORS de polling)
      withCredentials: true,
      auth: { token: `Bearer ${token}` }, // muchos servidores esperan el 'Bearer'
      query: { token },                   // por si el servidor lee desde query en vez de auth
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    setSocket(s);
    (window as any).__sock = s; // útil para debug en consola

    // ==== LOGS ÚTILES
    s.on('connect', () => {
      console.log('[socket] CONNECTED id=', s.id);
      // Re-join de todas las salas que teníamos apuntadas
      joined.current.forEach(id => s.emit('conversation:join', id));
    });
    s.on('disconnect', (reason) => {
      console.warn('[socket] DISCONNECT', reason);
    });
    s.on('connect_error', (err: any) => {
      console.error('[socket] CONNECT_ERROR', err?.message, err);
    });
    // Saber si hizo upgrade a WS
    (s.io.engine as any).on?.('upgrade', (transport: any) => {
      console.log('[socket] upgraded to', transport?.name);
    });

    // ==== MENSAJES ENTRANTES
    s.on('message:new', (msg: any) => {
      const key = String(typeof msg.conv === 'object' ? msg.conv?._id : msg.conv);
      const normalized: ChatMessage = {
        ...msg,
        conv: key,
        from: String(typeof msg.from === 'object' ? msg.from?._id : msg.from),
      };
      setMessagesByConv(prev => ({ ...prev, [key]: [...(prev[key] || []), normalized] }));
    });

    // ==== TYPING
    s.on('typing', ({ convId, userId, typing }: TypingPayload) => {
      setTypingByConv(prev => {
        const set = new Set(prev[convId] || []);
        typing ? set.add(userId) : set.delete(userId);
        return { ...prev, [convId]: Array.from(set) };
      });
    });

    return () => {
      s.removeAllListeners();
      s.close();
    };
  }, []);

  const value = useMemo(() => ({
    socket,
    messagesByConv,
    typingByConv,
    joinConversation: (convId: string) => {
      joined.current.add(convId);
      if (socket?.connected) {
        socket.emit('conversation:join', convId);
      } else {
        console.log('[socket] join queued until connect', convId);
      }
    },
    // SIEMPRE persiste por REST y luego emite por socket
    sendMessage: async (convId: string, text: string) => {
      if (!text?.trim()) return;
      try {
        const { data } = await api.post(`/chat/${convId}/messages`, { text });
        setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
        socket?.emit('message:send', data); // notificación en tiempo real
      } catch (err) {
        console.error('[sendMessage] error', err);
      }
    },
    setHistory: (convId: string, msgs: ChatMessage[]) =>
      setMessagesByConv(prev => ({ ...prev, [convId]: msgs })),
  }), [socket, messagesByConv, typingByConv]);

  return <ChatCtx.Provider value={value}>{children}</ChatCtx.Provider>;
};
