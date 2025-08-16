import { useChatRoom } from '../hooks/useChatRoom';
import { ChatInput, MessagesList } from '../components';
import s from './ChatRoom.module.css';

export default function ChatRoom() {
  const {
    convId,
    msgs,
    myId,
    text,
    setText,
    loading,
    notFound,
    listRef,
    endRef,
    handleSubmit,
    handleKeyDown,
  } = useChatRoom();

  if (!convId) {
    return (
      <div className={`${s.chat} mainList`}>
        <p>Conversación no especificada.</p>
      </div>
    );
  }
  if (notFound) {
    return (
      <div className={`${s.chat} mainList`}>
        <p>Conversación no encontrada.</p>
      </div>
    );
  }

  return (
    <div className={`${s.chat} mainList`}>
      <MessagesList msgs={msgs} myId={myId} loading={loading} listRef={listRef} endRef={endRef} />
      <ChatInput
        text={text}
        setText={setText}
        loading={loading}
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
