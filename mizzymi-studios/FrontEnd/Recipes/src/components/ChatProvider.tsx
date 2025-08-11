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
      auth: { token },
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
    setSocket(s);

    s.on('connect', () => {
      console.log('socket connected', s.id);
      joined.current.forEach(id => s.emit('conversation:join', id));
    });

    s.on('connect_error', (err) => console.error('socket connect_error:', err?.message, err));
    s.on('error', (err) => console.error('socket error:', err));
    s.on('reconnect', (n) => console.log('socket reconnected', n));

    s.on('message:new', (msg: any) => {
      const key = typeof msg.conv === 'string' ? msg.conv : (msg.conv?._id || String(msg.conv));
      const normalized = {
        ...msg,
        conv: String(key),
        from: typeof msg.from === 'object' ? String(msg.from?._id ?? msg.from?.id ?? '') : String(msg.from ?? ''),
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

    return () => { s.close(); };
  }, []);

  const value = useMemo(() => ({
    socket,
    messagesByConv,
    typingByConv,
    joinConversation: (convId: string) => {
      joined.current.add(convId);
      socket?.emit('conversation:join', convId);
    },
    sendMessage: async (convId: string, text: string) => {
      if (!text?.trim()) return;
      if (socket?.connected) {
        socket.emit('message:send', { convId, text });
      } else {
        // Fallback REST
        const { data } = await api.post(`/chats/${convId}/messages`, { text });
        setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
      }
    },
    setHistory: (convId: string, msgs: ChatMessage[]) =>
      setMessagesByConv(prev => ({ ...prev, [convId]: msgs })),
  }), [socket, messagesByConv, typingByConv]);

  return <ChatCtx.Provider value={value}>{children}</ChatCtx.Provider>;
};
