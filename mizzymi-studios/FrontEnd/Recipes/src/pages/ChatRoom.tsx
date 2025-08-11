// pages/ChatRoom.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';
import type { ChatMessage } from '../models/recipe';

// Extrae un ID de cualquier forma común
const extractId = (v: any): string => {
    if (!v) return '';
    if (typeof v === 'object') {
        return String(v._id ?? v.id ?? v.userId ?? v.user?._id ?? v.user?.id ?? '').trim();
    }
    return String(v).trim();
};

// Hook para obtener tu propio ID
const useMyId = () => {
    const reduxUser = useSelector((s: any) => s.auth?.user);
    return useMemo(() => {
        // 1) Intenta sacarlo del estado Redux
        const fromRedux =
            reduxUser?._id ??
            reduxUser?.id ??
            reduxUser?.user?._id ??
            reduxUser?.user?.id ??
            reduxUser?.userId ??
            '';

        if (fromRedux) {
            const id = String(fromRedux).trim();
            localStorage.setItem('UserId', id); // cache en LS
            return id;
        }

        // 2) Fallback: localStorage
        const fromLS = (localStorage.getItem('UserId') ?? '').trim();
        return fromLS;
    }, [reduxUser]);
};

export default function ChatRoom() {
    const { convId } = useParams();
    const { joinConversation, sendMessage, messagesByConv, setHistory } = useChat();

    const msgs = messagesByConv[convId || ''] || [];
    const [text, setText] = useState('');
    const listRef = useRef<HTMLDivElement>(null);

    const myId = useMyId();

    // Scroll automático al final cuando cambian los mensajes
    useEffect(() => {
        listRef.current?.scrollTo({
            top: listRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [msgs.length]);

    // Marcar como leídos al montar
    useEffect(() => {
        if (!convId) return;
        const mark = async () => {
            try {
                await api.patch(`/chats/${convId}/read`);
            } catch { }
        };
        mark();
    }, [convId]);

    // Marcar como leídos cuando llega un mensaje de otro
    useEffect(() => {
        if (!convId) return;
        const last = msgs.at(-1);
        if (!last) return;
        const lastFromId = extractId(last.from);
        if (lastFromId && myId && lastFromId !== myId) {
            api.patch(`/chats/${convId}/read`).catch(() => { });
        }
    }, [convId, msgs, myId]);

    // Cargar historial + unirse a la sala
    useEffect(() => {
        if (!convId) return;
        joinConversation(convId);
        (async () => {
            const { data } = await api.get(`/chats/${convId}/messages?limit=30`);
            setHistory(convId, data);
        })();
    }, [convId]);

    return (
        <div className="chat">
            <div className="chat-messages" ref={listRef}>
                {msgs.map((m: ChatMessage, i: any) => {
                    const fromId = extractId(m.from);
                    const isMine = !!myId && fromId === myId;
                    return (
                        <div key={m._id} className={`msg ${isMine ? 'mine' : ''}`}>
                            <div className="bubble">{m.text}</div>
                            <div className="time">
                                {new Date(m.createdAt).toLocaleTimeString()}
                                <span className="time"></span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <form
                className="chat-input"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!text.trim()) return;
                    if (!convId) return;
                    sendMessage(convId, text);
                    setText('');
                }}
            >
                <input
                    className="input"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Escribe un mensaje…"
                />
                <button className="btn-chat btn-primary" type="submit">
                    Enviar
                </button>
            </form>
        </div>
    );
}
