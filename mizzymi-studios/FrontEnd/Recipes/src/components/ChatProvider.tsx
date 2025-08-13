import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ChatMessage } from '../models/recipe';
import api from '../api/axios';

type TypingPayload = { convId: string; userId: string; typing: boolean };

type ChatContext = {
  isConnected: boolean;
  joinConversation: (convId: string) => void;
  leaveConversation: (convId: string) => void;
  sendMessage: (convId: string, text: string) => Promise<void>;
  setHistory: (convId: string, msgs: ChatMessage[]) => void;
  messagesByConv: Record<string, ChatMessage[]>;
  typingByConv: Record<string, string[]>;
  // opcional: emisor seguro genérico
  emitSafe: (event: string, payload?: any) => void;
};

const ChatCtx = createContext<ChatContext>(null as any);
export const useChat = () => useContext(ChatCtx);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, string[]>>({});
  const joined = useRef<Set<string>>(new Set());

  // emite de forma segura (espera a connect si hace falta)
  const emitSafe = (event: string, payload?: any) => {
    const s = socketRef.current;
    if (!s) return;
    const run = () => s.emit(event, payload);
    if (s.connected) run();
    else s.once('connect', run);
  };

  useEffect(() => {
    const token = localStorage.getItem('token') || '';
    // Usa 'Bearer ' para que el server no se líe
    const s = io('https://backendrecipes.reimii.com', {
      path: '/socket.io',
      transports: ['websocket', 'polling'], // permite fallback si el proxy aún no da upgrade
      auth: { token: `Bearer ${token}` },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socketRef.current = s;
    (window as any).__sock = s; // útil para debug

    s.on('connect', () => {
      setIsConnected(true);
      // re-entrar a todas las salas de conversación
      joined.current.forEach(id => s.emit('presence:enter', id));
    });

    s.on('connect_error', (err) => {
      setIsConnected(false);
      console.error('[socket] CONNECT_ERROR', err?.message, err);
    });

    s.on('disconnect', (reason) => {
      setIsConnected(false);
      console.warn('[socket] DISCONNECT', reason);
    });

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

    return () => {
      s.removeAllListeners();
      s.close();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, []);

  const joinConversation = (convId: string) => {
    if (!convId) return;
    joined.current.add(convId);
    emitSafe('presence:enter', convId);
  };

  const leaveConversation = (convId: string) => {
    if (!convId) return;
    joined.current.delete(convId);
    const s = socketRef.current;
    if (s?.connected) s.emit('presence:leave', convId); // no hace falta esperar a connect para salir
  };

  const sendMessage = async (convId: string, text: string) => {
    if (!text?.trim()) return;
    const s = socketRef.current;
    if (s?.connected) {
      s.emit('message:send', { convId, text });
      return;
    }
    // Fallback REST
    try {
      const { data } = await api.post(`/chats/${convId}/messages`, { text });
      setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
    } catch (err) {
      console.error('[sendMessage REST] error', err);
    }
  };

  // Buena práctica: presencia también en cambios de visibilidad
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        joined.current.forEach(id => {
          const s = socketRef.current;
          if (s?.connected) s.emit('presence:leave', id);
        });
      } else {
        joined.current.forEach(id => emitSafe('presence:enter', id));
      }
    };
    const onBeforeUnload = () => {
      const s = socketRef.current;
      if (!s?.connected) return;
      joined.current.forEach(id => s.emit('presence:leave', id));
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  const value: ChatContext = useMemo(() => ({
    isConnected,
    messagesByConv,
    typingByConv,
    joinConversation,
    leaveConversation,
    sendMessage,
    setHistory: (convId: string, msgs: ChatMessage[]) =>
      setMessagesByConv(prev => ({ ...prev, [convId]: msgs })),
    emitSafe,
  }), [isConnected, messagesByConv, typingByConv]);

  return <ChatCtx.Provider value={value}>{children}</ChatCtx.Provider>;
};
