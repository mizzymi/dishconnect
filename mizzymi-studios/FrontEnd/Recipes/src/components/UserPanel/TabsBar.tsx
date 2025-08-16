import btn from '../ui/Button.module.css';
import s from './TabsBar.module.css';

type Props = {
  active: 'mine' | 'saved' | 'friends';
  onChange: (t: 'mine' | 'saved' | 'friends') => void;
  onViewPublic: () => void;
  onLogout: () => void;
};

export default function TabsBar({ active, onChange, onViewPublic, onLogout }: Props) {
  return (
    <div className={s.container}>
      <div className={s.tabs}>
        <button
          type="button"
          className={`${btn.small} ${active === 'mine' ? btn.primary : btn.secondary}`}
          onClick={() => onChange('mine')}
        >
          Mis recetas
        </button>
        <button
          type="button"
          className={` ${btn.small} ${active === 'saved' ? btn.primary : btn.secondary}`}
          onClick={() => onChange('saved')}
        >
          Guardadas
        </button>
        <button
          type="button"
          className={` ${btn.small} ${active === 'friends' ? btn.primary : btn.secondary}`}
          onClick={() => onChange('friends')}
        >
          Amigos
        </button>
      </div>

      <div className={s.actions}>
        <button type="button" className={` ${btn.small} ${btn.secondary}`} onClick={onViewPublic}>
          Ver perfil público
        </button>
        <button type="button" className={` ${btn.small} ${btn.secondary}`} onClick={onLogout}>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
