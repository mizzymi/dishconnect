import Avatar from '../chat/Avatar';
import s from './FriendsGrid.module.css';

type Friend = { _id: string; username: string };

type Props = {
  friends: Friend[];
  loading: boolean;
  onOpenUser: (id: string) => void;
  onStartChat: (id: string) => void;
};

export default function FriendsGrid({ friends, loading, onOpenUser, onStartChat }: Props) {
  if (loading) return <div className="loader" />;

  if (friends.length === 0) {
    return <p className={s.empty}>Este usuario no tiene amigos.</p>;
  }

  return (
    <ul className={s.grid}>
      {friends.map(f => (
        <li key={f._id} className={s.card}>
          <button className={s.avatarBtn} onClick={() => onOpenUser(f._id)} title={`@${f.username}`}>
            <Avatar id={f._id} username={f.username} />
          </button>
          <button className={s.name} onClick={() => onOpenUser(f._id)} title={`@${f.username}`}>
            @{f.username}
          </button>
          <button className={s.msg} onClick={() => onStartChat(f._id)}>Mensaje</button>
        </li>
      ))}
    </ul>
  );
}
