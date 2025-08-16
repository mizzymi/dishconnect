import s from './CountersBar.module.css';

function Badge({ value, loading }: { value: number; loading?: boolean }) {
  return (
    <span className={s.badge} aria-label={loading ? 'Cargando…' : String(value)}>
      {loading ? '…' : value}
    </span>
  );
}

type Props = {
  recipesCount: number;
  likesCount: number;
  friendsCount: number;
  loadingLikes?: boolean;
  loadingFriends?: boolean;
};

export default function CountersBar({
  recipesCount, likesCount, friendsCount, loadingLikes, loadingFriends,
}: Props) {
  return (
    <div className={s.grid}>
      <div className={s.item}>
        <h3>Publicaciones</h3>
        <Badge value={recipesCount} />
      </div>
      <div className={s.item}>
        <h3>Recomendadas</h3>
        <Badge value={likesCount} loading={loadingLikes} />
      </div>
      <div className={s.item}>
        <h3>Amigos</h3>
        <Badge value={friendsCount} loading={loadingFriends} />
      </div>
    </div>
  );
}
