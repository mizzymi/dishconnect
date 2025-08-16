import { useNavigate } from 'react-router-dom';
import { RecipeGrid, RecipesFiltersContainer } from '../components';
import styles from './RecipeList.module.css';
import { useRecipeListFilters, useRecipes } from '../hooks';


export default function RecipeList() {
  const { recipes, loading } = useRecipes();
  const navigate = useNavigate();

  const {
    filtered,
    difficultyFilter, setDifficultyFilter,
    maxStepsFilter, setMaxStepsFilter,
    excludeAllergens, setExcludeAllergens,
    searchText, setSearchText,
    apply, reset,
  } = useRecipeListFilters({
    base: recipes,
    storageKey: 'recipeListFilters:v1',
    autoApplySaved: true,
  });

  const backendBaseUrl = 'https://backendrecipes.reimii.com';

  if (loading) return <div className="loader" />;

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>Todas las recetas</h2>

      <div className={styles.stickyBar}>
        <RecipesFiltersContainer
          difficultyFilter={difficultyFilter}
          setDifficultyFilter={setDifficultyFilter}
          maxStepsFilter={maxStepsFilter}
          setMaxStepsFilter={setMaxStepsFilter}
          searchText={searchText}
          setSearchText={setSearchText}
          excludeAllergens={excludeAllergens}
          setExcludeAllergens={setExcludeAllergens}
          onApply={apply}
          onReset={reset}
        />
      </div>

      {filtered.length === 0 ? (
        <p className={styles.empty}>No se encontraron recetas con los filtros seleccionados.</p>
      ) : (
        <RecipeGrid
          recipes={filtered}
          backendBaseUrl={backendBaseUrl}
          onOpen={(id) => navigate(`/recipes/${id}`)}
        />
      )}
    </div>
  );
}