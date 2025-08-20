import Avatar from '../chat/Avatar';
import s from '../publicProfile/SharePopover.module.css';

type Friend = { _id: string; username: string };

type Props = {
  recipeId: string;
  recipeTitle?: string;
  friends: Friend[];
  loading: boolean;
  onClose: () => void;
  onCopyLink: () => void;
  onSendTo: (friendId: string) => void;
  busy: boolean;
  sendingId: string | null;
};

export default function ShareRecipePopover({
  recipeId, recipeTitle, friends, loading, onClose, onCopyLink, onSendTo, busy, sendingId,
}: Props) {
  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-label="Compartir receta">
      <div className={s.panel}>
        <button className={s.close} onClick={onClose} aria-label="Cerrar">✕</button>

        <div className={s.header}>
          <h3 className={s.heading}>{recipeTitle ? `Compartir: ${recipeTitle}` : 'Compartir receta'}</h3>
          <button className={s.copy} onClick={onCopyLink}>Copiar enlace</button>
        </div>

        <div className={s.listWrap}>
          {loading ? (
            <div className={s.loader}><div className="loader" /></div>
          ) : friends.length === 0 ? (
            <p className={s.empty}>No hay amigos.</p>
          ) : (
            <ul className={s.grid}>
              {friends.map(f => (
                <li key={f._id} className={s.card}>
                  <div className={s.avatar}>
                    <Avatar id={f._id} username={f.username} size={66} />
                  </div>
                  <div className={s.name} title={`@${f.username}`}>@{f.username}</div>
                  <button
                    className={s.send}
                    onClick={() => onSendTo(f._id)}
                    disabled={busy && sendingId === f._id}
                  >
                    {busy && sendingId === f._id ? 'Enviando…' : 'Enviar'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
