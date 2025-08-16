import CommentItem from "./CommentItem";
import ReplyForm from "./ReplyForm";
import { useComments } from "../../hooks";
import s from "./Comments.module.css";

export default function Comments({ recipeId }: { recipeId: string }) {
  const {
    tree,
    loading,
    postingRoot,
    highlightId,
    setHighlightId,
    addRoot,
    onReplied,
    hasToken,
  } = useComments(recipeId);

  return (
    <div className={s.comments}>
      <ReplyForm
        onSubmit={addRoot}
        placeholder={hasToken ? "Escribe un comentario…" : "Inicia sesión para comentar"}
        disabled={!hasToken || postingRoot}
      />

      {loading && (
        <div className={`${s.commentMeta} ${s.loading}`}>
          Cargando comentarios…
        </div>
      )}

      <div className={s.list}>
        {tree.length === 0 && !loading && (
          <small className={s.commentMeta}>No hay comentarios aún.</small>
        )}

        {tree.map((c) => (
          <CommentItem
            key={c._id}
            node={c}
            recipeId={recipeId}
            onReplied={onReplied}
            highlightId={highlightId}
            setHighlightId={setHighlightId}
          />
        ))}
      </div>
    </div>
  );
}
