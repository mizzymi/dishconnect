import React from "react";
import { useFriendship } from "../../hooks";
import btn from "../ui/Button.module.css";

type Props = {
  targetUserId: string;
  friendName?: string;
};

const FriendButton: React.FC<Props> = ({ targetUserId, friendName }) => {
  const { status, loading, request, accept, remove } = useFriendship({ targetUserId });

  if (status === "self") return null;

  if (status === "friends") {
    return (
      <button
        className={`${btn.friend} ${btn.secondary}`}
        onClick={() => remove({ friendName })} // confirm por defecto = true
        disabled={loading}
      >
        Eliminar amigo
      </button>
    );
  }

  if (status === "requested") {
    return (
      <button
        className={`${btn.friend} ${btn.secondary}`} disabled>
        Solicitud enviada
      </button>
    );
  }

  if (status === "incoming") {
    return (
      <button
        className={`${btn.friend} ${btn.primary}`}
        onClick={accept}
        disabled={loading}
      >
        Aceptar solicitud
      </button>
    );
  }

  return (
    <button
      className={`${btn.friend} ${btn.secondary}`}
      onClick={request}
      disabled={loading}
    >
      Agregar amigo
    </button>
  );
};

export default FriendButton;
