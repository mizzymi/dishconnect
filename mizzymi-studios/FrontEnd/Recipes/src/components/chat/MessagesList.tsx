import React, { type RefObject } from 'react';
import type { ChatMessage } from '../../types';
import MessageBubble from './MessageBubble';
import s from './MessagesList.module.css';

type Props = {
  msgs: ChatMessage[];
  myId: string;
  loading: boolean;
  listRef: RefObject<HTMLDivElement>;
  endRef: RefObject<HTMLDivElement>;
};

const extractId = (v: any) => (typeof v === 'object' ? String(v?._id || '') : String(v || '')).trim();

const MessagesList: React.FC<Props> = ({ msgs, myId, loading, listRef, endRef }) => {
  return (
    <div className={s.wrapper} ref={listRef}>
      {loading ? (
        <div className={`loader ${s.loader}`} />
      ) : (
        msgs.map((m: any) => {
          const isMine = !!myId && extractId(m.from) === myId;
          return (
            <div key={m._id} className={`${s.msg} ${isMine ? s.mine : ''}`}>
              <MessageBubble msg={m} isMine={isMine} />
              <div className={`${s.time} ${isMine ? s.timeMine : ''}`}>
                {new Date(m.createdAt).toLocaleTimeString()}
              </div>
            </div>
          );
        })
      )}
      <div ref={endRef} style={{ height: 1 }} />
    </div>
  );
};

export default MessagesList;
