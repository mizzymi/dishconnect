import React from 'react';
import s from './ChatInput.module.css';

type Props = {
  text: string;
  setText: (v: string) => void;
  loading?: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
};

const ChatInput: React.FC<Props> = ({ text, setText, loading, onSubmit, onKeyDown }) => {
  return (
    <form className={s.form} onSubmit={onSubmit}>
      <input
        className={s.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={loading ? 'Cargando conversación…' : 'Escribe un mensaje…'}
        disabled={!!loading}
      />
      <button className={s.send} type="submit" disabled={!!loading}>
        Enviar
      </button>
    </form>
  );
};

export default ChatInput;
