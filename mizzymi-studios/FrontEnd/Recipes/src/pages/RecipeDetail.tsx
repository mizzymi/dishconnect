import { useEffect, type Key } from 'react';
import { useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { fetchRecipe, fetchRelatedRecipes } from '../features/recipes/recipeSlice';
import { useNavigate } from 'react-router-dom';
import Comments from '../components/Comments';
import SaveButton from '../components/SaveButton';
import LikeBar from '../components/LikeBar';
import StarRatingEditor from '../components/StarRatingEditor';
import { ALLERGENS } from '../constants/allergens';

export const RecipeDetail = () => {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { current, loading, error, related } = useAppSelector(state => state.recipes);
  const backendBaseUrl = 'https://backendrecipes.reimii.com';
  const navigate = useNavigate();

  useEffect(() => {
    if (id) dispatch(fetchRecipe(id));
  }, [id, dispatch]);

  useEffect(() => {
    if (current?.tags?.length) {
      const tagNames = current.tags.map(tag => (typeof tag === 'string' ? tag : tag.name));
      dispatch(fetchRelatedRecipes(tagNames));
    }
  }, [current, dispatch]);


  if (loading) return <div className="loader" />;
  if (error || !current) return <p className="text-error">Error al cargar la receta.</p>;
  function toCamelCaseFileName(text: string) {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .split(' ')
      .map((word, idx) =>
        idx === 0
          ? word.toLowerCase()
          : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      )
      .join('');
  }
  return (
    <div className="recipe-detail mainlist">
      <h2 className="text-heading">{current.title}</h2>
      <p className="text-subtle">Por:
        <span className="link" onClick={() => navigate(`/u/${current.author?._id}`)}>
          @{current.author?.username}
        </span>
      </p>


      {current.imageUrl && (
        <img
          src={`${backendBaseUrl}${current.imageUrl}`}
          alt={current.title}
          className="recipe-img"
        />
      )}
      <div className="flexlaterl2 btn" style={{ gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        {current.allergens?.map((allergenId: Key | null | undefined) => {
          const allergen = ALLERGENS.find(a => a.id === allergenId);
          if (!allergen) return null;
          return (
            <img
              key={allergenId}
              src={`/allergy/${toCamelCaseFileName(allergen.es)}.png`}
              alt={allergen.es}
              title={allergen.es}
              style={{ width: 28, height: 28 }}
            />
          );
        })}
      </div>
      <div className="tag-container mt-1">
        {current.tags?.map((tag, idx) => (
          <span key={idx} className="tag">
            {typeof tag === 'string' ? tag : tag.name}
          </span>
        ))}
      </div>

      <h3 className="text-subheading">Dificultad: {current.difficulty}</h3>

      <h3 className="text-subheading">Ingredientes</h3>
      <ul className="list">
        {current.ingredients.map((ing, idx) => (
          <li key={idx}>{ing}</li>
        ))}
      </ul>

      <h3 className="text-subheading">Pasos</h3>
      <ol className="list">
        {current.steps.map((step, idx) => (
          <li key={idx}>{step}</li>
        ))}
      </ol>
      <div className='flexlaterl'>

        <StarRatingEditor
          recipeId={current._id}
          initialAvg={Number(current.avgRating) || 0}
          initialMine={current.mineRating ?? null}
        />

        <LikeBar recipeId={current._id} />

      </div>
      <SaveButton recipeId={current._id} />

      <h3 className="text-subheading">Comentarios</h3>
      <Comments recipeId={current._id} />

      {related.length > 0 && (
        <>
          <h3 className="text-subheading">Recomendaciones</h3>
          <div className="grid">
            {related.slice(0, 3).map((recipe) => (
              <div
                key={recipe._id}
                onClick={() => navigate(`/recipes/${recipe._id}`)}
                style={{
                  cursor: 'pointer',
                  background: '#fff',
                  padding: '1rem',
                  borderRadius: '0.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}
              >
                <img
                  src={`${backendBaseUrl}${recipe.imageUrl}`}
                  alt={recipe.title}
                  style={{
                    width: '100%',
                    height: '150px',
                    objectFit: 'cover',
                    borderRadius: '0.5rem',
                    marginBottom: '0.5rem',
                  }}
                />
                <h4 style={{ fontSize: '1.1rem', marginBottom: '0.2rem' }}>{recipe.title}</h4>
                <small>Dificultad: {recipe.difficulty}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
