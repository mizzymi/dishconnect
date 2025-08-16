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
  emitSafe: (event: string, payload?: any) => void;
};

const ChatCtx = createContext<ChatContext>(null as any);
export const useChat = () => useContext(ChatCtx);

// ---------- socket singleton ----------
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'https://backendrecipes.reimii.com';
let socketSingleton: Socket | null = null;

function ensureSocket(token: string): Socket {
  if (socketSingleton) return socketSingleton;
  socketSingleton = io(SOCKET_URL, {
    path: '/socket.io',
    transports: ['websocket', 'polling'], // allow fallback if upgrade fails
    auth: { token: `Bearer ${token}` },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    autoConnect: false,
    forceNew: false, // reuse same Engine.IO instance
  });
  (window as any).__sock = socketSingleton; // handy for debugging in DevTools
  return socketSingleton;
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, string[]>>({});
  const joined = useRef<Set<string>>(new Set());
  const socketRef = useRef<Socket | null>(null);

  // Safe emitter (queues until connect)
  const emitSafe = (event: string, payload?: any) => {
    const s = socketRef.current;
    if (!s) return;
    const run = () => s.emit(event, payload);
    if (s.connected) run();
    else s.once('connect', run);
  };

  useEffect(() => {
    const token = localStorage.getItem('token') || '';
    const s = ensureSocket(token);
    socketRef.current = s;

    const onConnect = () => {
      setIsConnected(true);
      // re-enter all conversations
      joined.current.forEach(id => s.emit('presence:enter', id));
    };
    const onConnectError = (err: any) => {
      setIsConnected(false);
      console.error('[socket] CONNECT_ERROR', err?.message ?? err);
    };
    const onDisconnect = (reason: string) => {
      setIsConnected(false);
      console.warn('[socket] DISCONNECT', reason);
    };
    const onMessageNew = (msg: any) => {
      const key = String(typeof msg.conv === 'object' ? msg.conv?._id : msg.conv);
      const normalized: ChatMessage = {
        ...msg,
        conv: key,
        from: String(typeof msg.from === 'object' ? msg.from?._id : msg.from),
      };
      setMessagesByConv(prev => ({ ...prev, [key]: [...(prev[key] || []), normalized] }));
    };
    const onTyping = ({ convId, userId, typing }: TypingPayload) => {
      setTypingByConv(prev => {
        const set = new Set(prev[convId] || []);
        typing ? set.add(userId) : set.delete(userId);
        return { ...prev, [convId]: Array.from(set) };
      });
    };

    s.on('connect', onConnect);
    s.on('connect_error', onConnectError);
    s.on('disconnect', onDisconnect);
    s.on('message:new', onMessageNew);
    s.on('typing', onTyping);

    if (!s.connected) s.connect();

    return () => {
      // IMPORTANT: do NOT s.close() here; StrictMode would close mid-handshake.
      s.off('connect', onConnect);
      s.off('connect_error', onConnectError);
      s.off('disconnect', onDisconnect);
      s.off('message:new', onMessageNew);
      s.off('typing', onTyping);
      // keep socket instance alive across remounts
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
    if (s?.connected) s.emit('presence:leave', convId);
  };

  const sendMessage = async (convId: string, text: string) => {
    if (!text?.trim()) return;
    const s = socketRef.current;
    if (s?.connected) {
      s.emit('message:send', { convId, text });
      return;
    }
    // Fallback REST if offline
    try {
      const { data } = await api.post(`/chats/${convId}/messages`, { text });
      setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
    } catch (err) {
      console.error('[sendMessage REST] error', err);
    }
  };

  // Presence on tab visibility / unload
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        const s = socketRef.current;
        if (s?.connected) {
          joined.current.forEach(id => s.emit('presence:leave', id));
        }
      } else {
        joined.current.forEach(id => emitSafe('presence:enter', id));
      }
    };
    const onBeforeUnload = () => {
      const s = socketRef.current;
      if (!s?.connected) return;
      joined.current.forEach(id => s.emit('presence:leave', id));
      // Here it IS safe to close the socket because the page is actually leaving.
      s.disconnect();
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
