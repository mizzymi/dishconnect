import React, { type RefObject } from 'react';
import type { ChatMessage } from '../../types';
import MessageBubble from './MessageBubble';
import RecipeMessageBubble from './RecipeMessageBubble';
import s from './MessagesList.module.css';

type Props = {
  msgs: ChatMessage[];
  myId: string;
  loading: boolean;
  listRef: RefObject<HTMLDivElement>;
  endRef: RefObject<HTMLDivElement>;
};

const extractId = (v: any) => (typeof v === 'object' ? String(v?._id || '') : String(v || '')).trim();

const isRecipeObj = (v: any) =>
  v && typeof v === 'object' && ('title' in v || 'imageUrl' in v || 'difficulty' in v);

const MessagesList: React.FC<Props> = ({ msgs, myId, loading, listRef, endRef }) => {
  return (
    <div className={s.wrapper} ref={listRef}>
      {loading ? (
        <div className={`loader ${s.loader}`} />
      ) : (
        msgs.map((m: any) => {
          const isMine = !!myId && extractId(m.from) === myId;
          const showRecipe = !!m.recipe && isRecipeObj(m.recipe);

          return (
            <div key={m._id} className={`${s.msg} ${isMine ? s.mine : ''}`}>
              {showRecipe ? (
                <RecipeMessageBubble recipe={m.recipe} mine={isMine} />
              ) : m.recipe && !showRecipe ? (
                <MessageBubble msg={{ ...m, text: m.text || '🍽️ Receta adjunta' }} isMine={isMine} />
              ) : (
                <MessageBubble msg={m} isMine={isMine} />
              )}

              <div className={`${s.time} ${isMine ? s.timeMine : ''}`}>
                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
