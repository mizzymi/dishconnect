import { useEffect, useState } from 'react';
import type { Recipe } from '../models/recipe';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { FiltrosComponent } from '../components/FiltrosComponent';
import StarRating from '../components/StarRating';
import { useToast } from '../components/ToastProvider';

export const RecipeList = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [maxStepsFilter, setMaxStepsFilter] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    api.get('/recipes')
      .then(res => {
        if (Array.isArray(res.data?.items)) {
          // si backend devuelve { items, total }, usa items
          setRecipes(res.data.items);
        } else if (Array.isArray(res.data)) {
          setRecipes(res.data);
        } else {
          console.error('Expected an array or items[] but got:', res.data);
          setRecipes([]);
        }
      })
      .catch(() => toast.showToast('Error cargando recetas', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const filteredRecipes = recipes.filter(r =>
    (difficultyFilter ? r.difficulty === difficultyFilter : true) &&
    (maxStepsFilter === '' || r.steps.length <= Number(maxStepsFilter)) &&
    (tagFilter.length === 0 || r.tags?.some(t => {
      const tagName = typeof t === 'string' ? t : t.name;
      return tagFilter.includes(tagName);
    })) &&
    (searchText === '' ||
      r.title.toLowerCase().includes(searchText.toLowerCase()) ||
      r.description.toLowerCase().includes(searchText.toLowerCase())
    )
  );

  const allTags = Array.from(new Set(
    recipes.flatMap(r => r.tags?.map(tag => typeof tag === 'string' ? tag : tag.name) || [])
  )).sort();

  const backendBaseUrl = 'https://backendrecipes.reimii.com';

  if (loading) return <div className="loader" />;

  return (
    <div className='mainlist'>
      <h2 className="text-heading">Todas las recetas</h2>

      <FiltrosComponent
        difficultyFilter={difficultyFilter}
        setDifficultyFilter={setDifficultyFilter}
        maxStepsFilter={maxStepsFilter}
        setMaxStepsFilter={setMaxStepsFilter}
        tagFilter={tagFilter}
        setTagFilter={setTagFilter}
        searchText={searchText}
        setSearchText={setSearchText}
        allTags={allTags}
      />

      {filteredRecipes.length === 0 && (
        <p>No se encontraron recetas con los filtros seleccionados.</p>
      )}
      <div className="grid">
        {filteredRecipes.map((r) => (
          <div
            key={r._id}
            className="p-1 mb-2 flex"
            style={{
              backgroundColor: 'white',
              borderRadius: '0.5rem',
              boxShadow: '0 0.2rem 0.5rem rgba(0,0,0,0.1)',
              cursor: 'pointer',
            }}
            onClick={() => navigate(`/recipes/${r._id}`)}
          >
            <div className='flexlaterl'>
              <img
                src={`${backendBaseUrl}${r.imageUrl}`}
                alt={r.title}
                className="recipe-img"
              />
              <h3 className="text-subheading">{r.title}</h3>
            </div>
            <p><strong>Hecho por: <em>@{r.author?.username}</em></strong></p>
            <p className="text-body">{r.description}</p>
            <p><strong>Pasos:</strong> {r.steps.length}</p>
            <p><strong>Etiquetas:</strong> {r.tags?.map(t => typeof t === 'string' ? t : t.name).join(', ')}</p>
            <StarRating recipeId={r._id} initialAvg={Number(r.avgRating) || 0} />
            <button className="btn btn-primary mt-1">Ver receta</button>
          </div>
        ))}
      </div>
    </div>
  );
};
