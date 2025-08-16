import React from 'react';
import Avatar from './Avatar';
import { parseSharedProfileFromText } from './utils';
import s from './MessageBubble.module.css';

type Props = {
  msg: { text: string; meta?: any };
  isMine: boolean;
};

const MessageBubble: React.FC<Props> = ({ msg, isMine }) => {
  const share = msg.meta?.share;
  let data: { userId: string; username: string; url?: string } | null = null;

  if (share?.type === 'profile' && share.userId && share.username) {
    data = { userId: String(share.userId), username: String(share.username) };
  } else {
    const parsed = parseSharedProfileFromText(msg.text);
    if (parsed) data = { userId: parsed.userId, username: parsed.username, url: parsed.url };
  }

  if (data) {
    const url = data.url ?? `/u/${data.userId}`;
    return (
      <div className={`${s.bubble} ${s.share} ${isMine ? s.mine : ''}`}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Avatar id={data.userId} username={data.username} size={36} />
          <div>
            <strong>@{data.username}</strong>
            <div>
              <a href={url} className="link">Ver perfil</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <div className={`${s.bubble} ${isMine ? s.mine : ''}`}>{msg.text}</div>;
};

export default MessageBubble;
