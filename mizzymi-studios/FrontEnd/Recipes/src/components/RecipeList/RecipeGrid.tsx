import type { Recipe } from '../../types';
import RecipeCard from './RecipeCard';
import styles from './RecipeGrid.module.css';

type Props = {
  recipes: Recipe[];
  backendBaseUrl: string;
  onOpen: (id: string) => void;
};

export default function RecipeGrid({ recipes, backendBaseUrl, onOpen }: Props) {
  return (
    <div className={styles.grid}>
      {recipes.map(r => (
        <RecipeCard
          key={r._id}
          recipe={r}
          backendBaseUrl={backendBaseUrl}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
