import React from "react";
import s from "./NotificationBell.module.css";
import NotificationMenu from "./NotificationMenu";
import { useNotifications } from "../../hooks";
import { useNavigate } from "react-router-dom";

const NotificationBell: React.FC = () => {
  const {
    items,
    open,
    loading,
    msgCount,
    totalBadge,
    toggleOpen,
    openNotification,
    delOne,
  } = useNotifications();

  const navigate = useNavigate();

  return (
    <div className={s.container}>
      <button
        className={s.btn}
        onClick={toggleOpen}
        aria-label="Notificaciones"
        title="Notificaciones"
      >
        <img src="/notification.png" alt="Notificaciones" />
        {totalBadge != '' && <span className={s.badge}>{totalBadge}</span>}
      </button>

      <NotificationMenu
        open={open}
        items={items}
        loading={loading}
        msgCount={msgCount}
        onGoChats={() => {
          navigate("/chats");
        }}
        onOpenNoti={openNotification}
        onDeleteNoti={delOne}
      />
    </div>
  );
};

export default NotificationBell;
