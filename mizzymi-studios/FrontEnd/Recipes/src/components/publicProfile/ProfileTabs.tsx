import btn from '../ui/Button.module.css';
import s from './ProfileTabs.module.css';

type Props = {
  active: 'recipes' | 'likes' | 'friends';
  onChange: (t: 'recipes' | 'likes' | 'friends') => void;
};

export default function ProfileTabs({ active, onChange }: Props) {
  return (
    <div className={s.container}>
      <button
        type="button"
        className={`${btn.small} ${active === 'recipes' ? btn.primary : btn.secondary}`}
        onClick={() => onChange('recipes')}
      >
        Publicaciones
      </button>
      <button
        type="button"
        className={`${btn.small} ${active === 'likes' ? btn.primary : btn.secondary}`}
        onClick={() => onChange('likes')}
      >
        Recomendadas
      </button>
      <button
        type="button"
        className={`${btn.small} ${active === 'friends' ? btn.primary : btn.secondary}`}
        onClick={() => onChange('friends')}
      >
        Amigos
      </button>
    </div>
  );
}
