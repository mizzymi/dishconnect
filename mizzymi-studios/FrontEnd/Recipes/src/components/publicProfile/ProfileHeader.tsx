import { FriendButton } from '../friends';
import Avatar from '../chat/Avatar';
import s from './ProfileHeader.module.css';

type Props = {
    userId: string;
    username: string;
    onToggleShare: () => void;
    showShare: boolean;
    children?: React.ReactNode;
};

export default function ProfileHeader({ userId, username, onToggleShare, showShare, children }: Props) {
    return (
        <header className={s.header}>
            <div className={s.left}>
                <Avatar id={userId} username={username} size={72} ring />
                <h2 className={s.title}>@{username}</h2>
            </div>

            <div className={s.actions}>
                <FriendButton targetUserId={userId} />
                <button type="button" className={s.shareBtn} onClick={onToggleShare} aria-expanded={showShare}>
                    Compartir perfil
                </button>
            </div>

            {children}
        </header>
    );
}
