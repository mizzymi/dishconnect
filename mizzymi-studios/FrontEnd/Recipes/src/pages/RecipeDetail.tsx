import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { fetchRecipe } from '../features/recipes/recipeSlice';

export const RecipeDetail = () => {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { current, loading, error } = useAppSelector(state => state.recipes);
  const backendBaseUrl = import.meta.env.VITE_BACKEND_URL;

  useEffect(() => {
    if (id) dispatch(fetchRecipe(id));
  }, [id, dispatch]);

  if (loading) return <div className="loader" />;
  if (error || !current) return <p className="text-error">Error al cargar la receta.</p>;

  return (
    <div className="recipe-detail">
      <h2 className="text-heading">{current.title}</h2>
      <p className="text-subtle">Por: {current.author?.username || 'Desconocido'}</p>

      {current.imageUrl && (
        <img
          src={`${backendBaseUrl}${current.imageUrl}`}
          alt={current.title}
          className="recipe-img"
        />
      )}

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

      <h3 className="text-subheading">Resumen</h3>
      <p>{current.summary || 'No hay resumen disponible.'}</p>
    </div>
  );
};
