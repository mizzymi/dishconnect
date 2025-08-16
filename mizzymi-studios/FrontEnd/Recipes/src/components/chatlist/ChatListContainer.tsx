import React from "react";
import { useNavigate } from "react-router-dom";
import { useChatList } from "../../hooks/useChatList";
import ChatListView from "./ChatListView";

const ChatListContainer: React.FC = () => {
  const { loading, recentConvs, friendsWithoutChat, unreadByConv, startChatWith } = useChatList();
  const navigate = useNavigate();

  const handleStartChat = async (friendId: string) => {
    try {
      const convId = await startChatWith(friendId);
      navigate(`/chat/${convId}`);
    } catch (e) {
      console.error("No se pudo crear/abrir la conversación", e);
    }
  };

  return (
    <ChatListView
      loading={loading}
      recentConvs={recentConvs}
      unreadByConv={unreadByConv}
      friends={friendsWithoutChat}
      onStartChat={handleStartChat}
    />
  );
};

export default ChatListContainer;
