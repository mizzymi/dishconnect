import type { RecipeLite } from '../../hooks/useUserPanel';
import RecipeCardLite from './RecipeCardLite';
import s from './RecipesGrid.module.css';

type Props = {
  recipes: RecipeLite[];
  backendBaseUrl: string;
  variant: 'mine' | 'saved';
  onOpen: (id: string) => void;
  onEdit?: (id: string) => void;
  onRemoveSaved?: (id: string) => void;
};

export default function RecipesGrid({
  recipes, backendBaseUrl, variant, onOpen, onEdit, onRemoveSaved,
}: Props) {
  return (
    <div className={s.grid}>
      {recipes.map(r => (
        <RecipeCardLite
          key={r._id}
          recipe={r}
          backendBaseUrl={backendBaseUrl}
          variant={variant}
          onOpen={() => onOpen(r._id)}
          onEdit={onEdit ? () => onEdit(r._id) : undefined}
          onRemoveSaved={onRemoveSaved ? () => onRemoveSaved(r._id) : undefined}
        />
      ))}
    </div>
  );
}
