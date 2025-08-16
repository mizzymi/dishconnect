import React from 'react';
import s from './Avatar.module.css';
import { getInitials, hashGradient } from './utils';

type Props = { id: string; username: string; size?: number; ring?: boolean };

const Avatar: React.FC<Props> = ({ id, username, size = 36, ring = false }) => {
  return (
    <div
      className={`${s.avatar} ${ring ? s.ring : ''}`}
      style={{
        width: size,
        height: size,
        background: hashGradient(id || username),
        fontSize: Math.max(12, Math.round(size / 3)),
      }}
      aria-label={username}
      title={`@${username}`}
    >
      <span>{getInitials(username)}</span>
    </div>
  );
};

export default Avatar;
