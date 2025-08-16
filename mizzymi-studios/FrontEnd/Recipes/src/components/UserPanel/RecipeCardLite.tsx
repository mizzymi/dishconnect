import type { RecipeLite } from '../../hooks/useUserPanel';
import btn from '../ui/Button.module.css';
import s from './RecipeCardLite.module.css';

type Props = {
  recipe: RecipeLite;
  backendBaseUrl: string;
  variant: 'mine' | 'saved';
  onOpen: () => void;
  onEdit?: () => void;
  onRemoveSaved?: () => void;
};

export default function RecipeCardLite({
  recipe, backendBaseUrl, variant, onOpen, onEdit, onRemoveSaved,
}: Props) {
  return (
    <article className={s.card}>
      {recipe.imageUrl && (
        <img
          src={`${backendBaseUrl}${recipe.imageUrl}`}
          alt={recipe.title}
          className={s.img}
        />
      )}

      {variant === 'mine' && (
        <p className={s.rating}>
          Valoración: {Number(recipe.avgRating || 0).toFixed(2)} / 5
        </p>
      )}

      <div className={s.actions}>
        {variant === 'mine' ? (
          <>
            <button className={`${btn.btn} ${btn.secondary}`} onClick={onEdit}>Editar</button>
            <button className={`${btn.btn} ${btn.primary}`} onClick={onOpen}>Ver</button>
          </>
        ) : (
          <>
            <button className={`${btn.btn} ${btn.primary}`} onClick={onOpen}>Ver</button>
            <button className={`${btn.btn} ${btn.secondary}`} onClick={onRemoveSaved}>Quitar</button>
          </>
        )}
      </div>
    </article>
  );
}
