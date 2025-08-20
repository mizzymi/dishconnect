import { useNavigate, useParams } from 'react-router-dom';
import { useRecipeDetail } from '../hooks';
import {
  ActionBar, AllergensRow, Comments, IngredientsList, RecipeHeroImage,
  RecommendationsGrid, ShareRecipePopover, StepsList, TagsChips, TitleAuthor
} from '../components';
import { useShareRecipe } from '../hooks/useShareRecipe';
import styles from './RecipeDetail.module.css';
import btn from '../components/ui/Button.module.css'

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { current, loading, error, related, backendBaseUrl } = useRecipeDetail(id);
  const navigate = useNavigate();

  const share = useShareRecipe({
    recipeId: current?._id,
    recipeTitle: current?.title,
  });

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

      <div style={{ margin: '12px 0' }}>
        <button className={btn.btn} onClick={() => share.setShowShareMenu(true)}>📤 Compartir por chat</button>
      </div>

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

      {share.showShareMenu && (
        <ShareRecipePopover
          recipeId={current._id}
          recipeTitle={current.title}
          friends={share.shareFriends}
          loading={share.loadingMyFriends}
          onClose={() => share.setShowShareMenu(false)}
          onCopyLink={share.copyRecipeLink}
          onSendTo={share.sendRecipeToFriend}
          busy={share.sharingBusy}
          sendingId={share.sendingId}
        />
      )}
    </div>
  );
}
