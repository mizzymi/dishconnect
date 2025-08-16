import React, { useState } from "react";
import type { CommentNode } from "../../types/comments";
import Username from "./Username";
import ReplyForm from "./ReplyForm";
import { useSubmitReply } from "../../hooks";
import s from "./Comments.module.css";
import btn from "../ui/Button.module.css";

type Props = {
  node: CommentNode;
  recipeId: string;
  onReplied: (parentId: string, reply: CommentNode) => void;
  highlightId?: string | null;
  setHighlightId: (id: string | null) => void;
};

const CommentItem: React.FC<Props> = ({
  node,
  recipeId,
  onReplied,
  highlightId,
  setHighlightId,
}) => {
  const [openReply, setOpenReply] = useState(false);

  const { submitReply, posting } = useSubmitReply({
    recipeId,
    parentId: node._id,
    onReplied,
    setHighlightId,
  });

  const isNew = highlightId === node._id;

  return (
    <div className={s.commentItem}>
      <div className={`${s.commentCard} ${isNew ? s.isNew : ""}`}>
        <div className={s.commentHeader}>
          <span className={s.commentUsername}>
            <Username user={node.user} />
          </span>
          <span className={s.commentMeta}>
            {node.createdAt ? new Date(node.createdAt).toLocaleString() : ""}
          </span>
        </div>

        <div className={s.commentText}>{node.text}</div>

        <div className={s.commentActions}>
          <button
            type="button"
            className={`${btn.btn} ${btn.ghost}`}
            onClick={() => setOpenReply((v) => !v)}
          >
            {openReply ? "Cancelar" : "Responder"}
          </button>
        </div>

        {openReply && (
          <ReplyForm onSubmit={submitReply} autoFocus disabled={posting} />
        )}
      </div>

      {node.replies && node.replies.length > 0 && (
        <div className={s.replyChildren}>
          {node.replies.map((r) => (
            <CommentItem
              key={r._id}
              node={r}
              recipeId={recipeId}
              onReplied={onReplied}
              highlightId={highlightId}
              setHighlightId={setHighlightId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentItem;
