import { useEffect } from 'react';
import { useChat } from '../components';

export function useChatPresence(convId?: string) {
  const { socket, joinConversation } = (useChat() as any) ?? {};

  useEffect(() => {
    if (!convId) return;
    if (joinConversation) joinConversation(convId);

    const onVisibility = () => {
      if (!socket) return;
      if (document.visibilityState === 'hidden') socket.emit?.('presence:leave', convId);
      else if (socket.connected) socket.emit?.('presence:enter', convId);
    };
    const onBeforeUnload = () => socket?.emit?.('presence:leave', convId);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);

    if (socket?.connected) socket.emit?.('presence:enter', convId);
    else socket?.once?.('connect', () => socket.emit?.('presence:enter', convId));

    return () => {
      socket?.emit?.('presence:leave', convId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [convId, joinConversation, socket]);
}
