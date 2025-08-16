import { useState, useEffect, type Key } from 'react';
import type { Recipe } from '../models/recipe';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { FiltrosComponent } from '../components/FiltrosComponent';
import StarRating from '../components/StarRating';
import { useToast } from '../components/ToastProvider';
import { ALLERGENS } from '../constants/allergens';

// 🔹 Función para convertir nombres a camelCase y sin tildes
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

export const RecipeList = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [filteredRecipes, setFilteredRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);

  // Filtros
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [maxStepsFilter, setMaxStepsFilter] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [excludeAllergens, setExcludeAllergens] = useState<string[]>([]);
  const [searchText, setSearchText] = useState<string>('');

  const navigate = useNavigate();
  const toast = useToast();
  const backendBaseUrl = 'https://backendrecipes.reimii.com';

  useEffect(() => {
    setLoading(true);
    api.get('/recipes')
      .then(res => {
        if (Array.isArray(res.data?.items)) {
          setRecipes(res.data.items);
          setFilteredRecipes(res.data.items);
        } else if (Array.isArray(res.data)) {
          setRecipes(res.data);
          setFilteredRecipes(res.data);
        } else {
          console.error('Expected an array or items[] but got:', res.data);
          setRecipes([]);
          setFilteredRecipes([]);
        }
      })
      .catch(() => toast.showToast('Error cargando recetas', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const applyFilters = () => {
    const filtered = recipes.filter(r =>
      (difficultyFilter ? r.difficulty === difficultyFilter : true) &&
      (maxStepsFilter === '' || r.steps.length <= Number(maxStepsFilter)) &&
      (tagFilter.length === 0 || r.tags?.some(t => {
        const tagName = typeof t === 'string' ? t : t.name;
        return tagFilter.includes(tagName);
      })) &&
      (excludeAllergens.length === 0 || !excludeAllergens.some(all => r.allergens?.includes(all))) &&
      (searchText === '' ||
        r.title.toLowerCase().includes(searchText.toLowerCase()) ||
        r.description.toLowerCase().includes(searchText.toLowerCase())
      )
    );
    setFilteredRecipes(filtered);
  };

  if (loading) return <div className="loader" />;

  return (
    <div className='mainlist'>
      <h2 className="text-heading">Todas las recetas</h2>
      <div className='sticky bg'>
        <FiltrosComponent
          difficultyFilter={difficultyFilter}
          setDifficultyFilter={setDifficultyFilter}
          maxStepsFilter={maxStepsFilter}
          setMaxStepsFilter={setMaxStepsFilter}
          searchText={searchText}
          setSearchText={setSearchText}
          excludeAllergens={excludeAllergens}
          setExcludeAllergens={setExcludeAllergens}
          onApply={applyFilters}
        />
      </div>

      {filteredRecipes.length === 0 && (
        <p>No se encontraron recetas con los filtros seleccionados.</p>
      )}
      <div className="grid">
        {filteredRecipes.map((r) => (
          <div
            key={r._id}
            className="p-1 mb-2 gridrecipes"
            style={{
              backgroundColor: 'white',
              borderRadius: '0.5rem',
              boxShadow: '0 0.2rem 0.5rem rgba(0,0,0,0.1)',
              cursor: 'pointer',
            }}
            onClick={() => navigate(`/recipes/${r._id}`)}
          >
            <img
              src={`${backendBaseUrl}${r.imageUrl}`}
              alt={r.title}
              className="recipe-img"
            />
            <div className='flexlaterl'>
              <h3 className='textcenter'>{r.title}</h3>
              <StarRating recipeId={r._id} initialAvg={Number(r.avgRating) || 0} />
            </div>

            {/* 🔹 Map de imágenes de alérgenos */}
            <div
              className="flexlaterl btn"
              style={{ gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'center' }}
            >
              {Array.isArray(r.allergens) &&
                r.allergens.map((allergenId) => {
                  const allergen = ALLERGENS.find((a) => a.id === allergenId);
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
            <div className='grid2'>
              <div className='flexlaterl2'>
                <img className='icon' src="/steps.png" />
                <p>{r.steps.length}</p>
              </div>
              <p><strong><em>@{r.author?.username}</em></strong></p>
            </div>
            <button className="btn btn-primary mt-1">Ver receta</button>
          </div>
        ))}
      </div>
    </div>
  );
};
