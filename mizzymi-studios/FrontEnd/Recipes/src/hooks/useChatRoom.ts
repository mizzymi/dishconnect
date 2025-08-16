import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useChat } from '../components';
import type { ChatMessage } from '../types';
import { useMyId } from './useMyId';
import { useChatPresence } from './useChatPresence';
import { useAutoStickScroll } from './useAutoStickScroll';

const extractId = (v: any): string => {
  if (!v) return '';
  if (typeof v === 'object') return String(v._id ?? v.id ?? v.userId ?? '').trim();
  return String(v).trim();
};

export function useChatRoom() {
  const { convId: convParam } = useParams<{ convId: string }>();
  const convId = (convParam ?? '').trim();

  const { socket, joinConversation, sendMessage, messagesByConv, setHistory } = (useChat() as any) ?? {};
  const msgs: ChatMessage[] = messagesByConv?.[convId] || [];

  const [text, setText] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  const listRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const { autoStickRef, scrollToBottom } = useAutoStickScroll(listRef, endRef);
  const didInitialScrollRef = useRef(false);

  const myId = useMyId();

  useChatPresence(convId || undefined);

  // primer scroll
  useLayoutEffect(() => {
    requestAnimationFrame(() => scrollToBottom(false));
  }, []); // eslint-disable-line

  useEffect(() => {
    didInitialScrollRef.current = false;
  }, [convId]);

  // al cargar mensajes por primera vez para esta conversación
  useEffect(() => {
    if (!convId || loading || !msgs.length || didInitialScrollRef.current) return;
    requestAnimationFrame(() => {
      scrollToBottom(false);
      setTimeout(() => scrollToBottom(false), 0);
    });
    didInitialScrollRef.current = true;
  }, [convId, loading, msgs.length, scrollToBottom]);

  // auto-stick cuando llegan mensajes nuevos
  useEffect(() => {
    if (!msgs.length) return;
    const last = msgs.at(-1) as any;
    const isMine = !!myId && extractId(last?.from) === myId;

    if (isMine || autoStickRef.current) {
      requestAnimationFrame(() => {
        scrollToBottom(true);
        setTimeout(() => scrollToBottom(true), 0);
      });
    }
  }, [msgs.length, myId, autoStickRef, scrollToBottom]);

  // Cargar historial + marcar leído al entrar
  useEffect(() => {
    if (!convId) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    joinConversation?.(convId);

    (async () => {
      try {
        const { data } = await api.get(`/chats/${convId}/messages?limit=30`);
        if (cancelled) return;
        setHistory?.(convId, data || []);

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

  const doSend = (value: string) => {
    if (!value.trim() || !convId) return;
    sendMessage?.(convId, value.trim());
    setText('');
    requestAnimationFrame(() => {
      scrollToBottom(true);
      setTimeout(() => scrollToBottom(true), 0);
    });
  };

  const handlers = useMemo(
    () => ({
      handleSubmit: (e: React.FormEvent) => {
        e.preventDefault();
        doSend(text);
      },
      handleKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          doSend(text);
        }
      },
    }),
    [text] // eslint-disable-line
  );

  return {
    convId,
    msgs,
    myId,
    text,
    setText,
    loading,
    notFound,
    listRef,
    endRef,
    doSend,
    ...handlers,
  };
}
