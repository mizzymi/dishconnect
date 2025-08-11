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
    const s = io('https://backendrecipes.reimii.com', {
      path: '/socket.io',
      transports: ['websocket'],
      withCredentials: true,
      auth: { token },          // <-- crudo
      query: { token },         // por si tu server lo mira aquí
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
    setSocket(s);
    (window as any).__sock = s;

    s.on('connect', () => {
      console.log('[socket] CONNECTED id=', s.id);
      joined.current.forEach(id => s.emit('conversation:join', id));
    });
    s.on('connect_error', (err) => console.error('[socket] CONNECT_ERROR', err?.message, err));
    s.on('disconnect', (reason) => console.warn('[socket] DISCONNECT', reason));

    s.on('message:new', (msg: any) => {
      const key = String(typeof msg.conv === 'object' ? msg.conv?._id : msg.conv);
      const normalized: ChatMessage = {
        ...msg,
        conv: key,
        from: String(typeof msg.from === 'object' ? msg.from?._id : msg.from),
      };
      setMessagesByConv(prev => ({ ...prev, [key]: [...(prev[key] || []), normalized] }));
    });

    s.on('typing', ({ convId, userId, typing }: TypingPayload) => {
      setTypingByConv(prev => {
        const set = new Set(prev[convId] || []);
        typing ? set.add(userId) : set.delete(userId);
        return { ...prev, [convId]: Array.from(set) };
      });
    });

    return () => { s.removeAllListeners(); s.close(); };
  }, []);

  const value = useMemo(() => ({
    socket,
    messagesByConv,
    typingByConv,
    joinConversation: (convId: string) => {
      joined.current.add(convId);
      if (socket?.connected) socket.emit('conversation:join', convId);
      else console.log('[socket] join queued', convId);
    },
    sendMessage: async (convId: string, text: string) => {
      if (!text?.trim()) return;
      // Si el socket está OK, persistimos por socket (el server guarda y re-emite)
      if (socket?.connected) {
        socket.emit('message:send', { convId, text });
        return;
      }
      // Fallback REST si no hay socket
      try {
        const { data } = await api.post(`/chats/${convId}/messages`, { text });
        setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
      } catch (err) {
        console.error('[sendMessage REST] error', err);
      }
    },
    setHistory: (convId: string, msgs: ChatMessage[]) =>
      setMessagesByConv(prev => ({ ...prev, [convId]: msgs })),
  }), [socket, messagesByConv, typingByConv]);

  return <ChatCtx.Provider value={value}>{children}</ChatCtx.Provider>;
};
