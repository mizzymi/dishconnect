import type { Recipe } from '../../types';
import { StarRating } from '../rating';
import { ALLERGENS } from '../../constants/allergens';
import { toCamelCaseFileName } from '../../utils/strings';
import styles from './RecipeCard.module.css';

type Props = {
  recipe: Recipe;
  backendBaseUrl: string;
  onOpen: (id: string) => void;
};

export default function RecipeCard({ recipe, backendBaseUrl, onOpen }: Props) {
  return (
    <article
      className={styles.card}
      onClick={() => onOpen(recipe._id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(recipe._id)}
    >
      <img
        src={`${backendBaseUrl}${recipe.imageUrl}`}
        alt={recipe.title}
        className={styles.recipeImg}
      />

      <div className={styles.titleRow}>
        <h3 className={styles.cardTitle}>{recipe.title}</h3>
        <StarRating recipeId={recipe._id} initialAvg={Number(recipe.avgRating) || 0} />
      </div>

      <div className={styles.allergensRow} aria-label="Alérgenos presentes">
        {Array.isArray(recipe.allergens) &&
          recipe.allergens.map((allergenId) => {
            const allergen = ALLERGENS.find((a) => a.id === allergenId);
            if (!allergen) return null;
            return (
              <img
                key={allergenId}
                src={`/allergy/${toCamelCaseFileName(allergen.es)}.png`}
                alt={allergen.es}
                title={allergen.es}
                className={styles.allergenIcon}
              />
            );
          })}
      </div>

      <div className={styles.metaRow}>
        <div className={styles.metaLeft}>
          <img className={styles.smallIcon} src="/steps.png" alt="Pasos" />
          <p>{recipe.steps.length}</p>
        </div>
        <p className={styles.author}>
          <strong>
            <em>@{recipe.author?.username}</em>
          </strong>
        </p>
      </div>

      <button type="button" className={`${styles.btn} ${styles.btnPrimary}`}>
        Ver receta
      </button>
    </article>
  );
}
