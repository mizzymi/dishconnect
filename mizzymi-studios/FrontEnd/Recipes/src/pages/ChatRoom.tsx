import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import { useChat } from '../components/ChatProvider';
import type { ChatMessage } from '../models/recipe';

const extractId = (v: any): string => {
    if (!v) return '';
    if (typeof v === 'object') {
        return String(v._id ?? v.id ?? v.userId ?? '').trim();
    }
    return String(v).trim();
};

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
    const { joinConversation, sendMessage, messagesByConv, setHistory } = useChat();
    const msgs = messagesByConv[convId || ''] || [];
    const [text, setText] = useState('');
    const listRef = useRef<HTMLDivElement>(null);
    const myId = useMyId();

    useEffect(() => {
        listRef.current?.scrollTo({
            top: listRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [msgs.length]);

    useEffect(() => {
        if (!convId) return;
        api.patch(`/chats/${convId}/read`).catch(() => { });
    }, [convId]);

    useEffect(() => {
        if (!convId) return;
        const last = msgs.at(-1);
        if (!last) return;
        const lastFromId = extractId(last.from);
        if (lastFromId && myId && lastFromId !== myId) {
            api.patch(`/chats/${convId}/read`).catch(() => { });
        }
    }, [convId, msgs, myId]);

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

            <form
                className="chat-input"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!text.trim() || !convId) return;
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
