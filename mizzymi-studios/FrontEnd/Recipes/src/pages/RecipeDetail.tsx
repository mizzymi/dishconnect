import { useNavigate, useParams } from 'react-router-dom';
import { useRecipeDetail } from '../hooks';
import { ActionBar, AllergensRow, IngredientsList, RecipeHeroImage, RecommendationsGrid, StepsList, TagsChips, TitleAuthor } from '../components';
import { Comments } from '../components';
import styles from './RecipeDetail.module.css';

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { current, loading, error, related, backendBaseUrl } = useRecipeDetail(id);
  const navigate = useNavigate();

  if (loading) return <div className="loader" />;
  if (error || !current) return <p className="text-error">Error al cargar la receta.</p>;

  return (
    <div className={`${styles.container} mainlist`}>
      <TitleAuthor
        title={current.title}
        authorId={current.author?._id}
        authorUsername={current.author?.username}
        onAuthorClick={(uid) => navigate(`/u/${uid}`)}
      />

      <RecipeHeroImage src={current.imageUrl ? `${backendBaseUrl}${current.imageUrl}` : ''} alt={current.title} />

      <AllergensRow allergens={current.allergens || []} />

      <TagsChips tags={current.tags || []} />

      <h3 className={styles.subheading}>Dificultad: {current.difficulty}</h3>

      <IngredientsList items={current.ingredients || []} />
      <StepsList items={current.steps || []} />

      <ActionBar
        recipeId={current._id}
        avgRating={Number(current.avgRating) || 0}
        mineRating={current.mineRating ?? null}
      />

      <h3 className={styles.subheading}>Comentarios</h3>
      <Comments recipeId={current._id} />

      {related?.length > 0 && (
        <>
          <h3 className={styles.subheading}>Recomendaciones</h3>
          <RecommendationsGrid
            recipes={related.slice(0, 3)}
            backendBaseUrl={backendBaseUrl}
            onOpen={(rid) => navigate(`/recipes/${rid}`)}
          />
        </>
      )}
    </div>
  );
}
