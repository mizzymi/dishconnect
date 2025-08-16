// ChatProvider.tsx
import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import api from '../api/axios';
import type { ChatMessage } from '../types';

type TypingPayload = { convId: string; userId: string; typing: boolean };

type ChatContext = {
  isConnected: boolean;
  messagesByConv: Record<string, ChatMessage[]>;
  typingByConv: Record<string, string[]>;
  joinConversation: (convId: string) => void;
  leaveConversation: (convId: string) => void;
  sendMessage: (convId: string, text: string) => Promise<void>;
  setHistory: (convId: string, msgs: ChatMessage[]) => void;
  on: (event: string, handler: (...args: any[]) => void) => void;
  off: (event: string, handler: (...args: any[]) => void) => void;
  emitSafe: (event: string, payload?: any) => void;
};

const defaultChatCtx: ChatContext = {
  isConnected: false,
  messagesByConv: {},
  typingByConv: {},
  joinConversation: () => {},
  leaveConversation: () => {},
  sendMessage: async () => {},
  setHistory: () => {},
  on: () => {},
  off: () => {},
  emitSafe: () => {},
};

const ChatCtx = createContext<ChatContext>(defaultChatCtx);
export const useChat = () => useContext(ChatCtx);

// ---------- socket singleton ----------
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'https://backendrecipes.reimii.com';
let socketSingleton: Socket | null = null;

function ensureSocket(token: string): Socket {
  if (socketSingleton) return socketSingleton;
  socketSingleton = io(SOCKET_URL, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    auth: { token: `Bearer ${token}` },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    autoConnect: false,
    forceNew: false,
  });
  (window as any).__sock = socketSingleton;
  return socketSingleton;
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, string[]>>({});
  const joined = useRef<Set<string>>(new Set());
  const socketRef = useRef<Socket | null>(null);

  const emitSafe = useCallback((event: string, payload?: any) => {
    const s = socketRef.current;
    if (!s) return;
    const run = () => s.emit(event, payload);
    if (s.connected) run(); else s.once('connect', run);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token') || '';
    const s = ensureSocket(token);
    socketRef.current = s;

    const onConnect = () => {
      setIsConnected(true);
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
      s.off('connect', onConnect);
      s.off('connect_error', onConnectError);
      s.off('disconnect', onDisconnect);
      s.off('message:new', onMessageNew);
      s.off('typing', onTyping);
    };
  }, []);

  const joinConversation = useCallback((convId: string) => {
    if (!convId) return;
    joined.current.add(convId);
    emitSafe('presence:enter', convId);
  }, [emitSafe]);

  const leaveConversation = useCallback((convId: string) => {
    if (!convId) return;
    joined.current.delete(convId);
    const s = socketRef.current;
    if (s?.connected) s.emit('presence:leave', convId);
  }, []);

  const sendMessage = useCallback(async (convId: string, text: string) => {
    if (!text?.trim()) return;
    const s = socketRef.current;
    if (s?.connected) { s.emit('message:send', { convId, text }); return; }
    try {
      const { data } = await api.post(`/chats/${convId}/messages`, { text });
      setMessagesByConv(prev => ({ ...prev, [convId]: [...(prev[convId] || []), data] }));
    } catch (err) {
      console.error('[sendMessage REST] error', err);
    }
  }, []);

  const on = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler);
  }, []);
  const off = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.off(event, handler);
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
    on,
    off,
    emitSafe,
  }), [isConnected, messagesByConv, typingByConv, joinConversation, leaveConversation, sendMessage, on, off, emitSafe]);

  return <ChatCtx.Provider value={value}>{children}</ChatCtx.Provider>;
};
