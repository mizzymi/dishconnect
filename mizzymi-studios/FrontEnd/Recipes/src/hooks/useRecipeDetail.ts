import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from './useRedux';
import { fetchRecipe, fetchRelatedRecipes } from '../features';

export function useRecipeDetail(id?: string) {
  const dispatch = useAppDispatch();
  const { current, loading, error, related } = useAppSelector((s) => s.recipes);

  // Cargar receta
  useEffect(() => {
    if (id) dispatch(fetchRecipe(id));
  }, [id, dispatch]);

  // Cargar relacionadas por tags
  useEffect(() => {
    if (current?.tags?.length) {
      const tagNames = current.tags.map((t: any) => (typeof t === 'string' ? t : t?.name)).filter(Boolean);
      if (tagNames.length) dispatch(fetchRelatedRecipes(tagNames));
    }
  }, [current, dispatch]);

  const backendBaseUrl = useMemo(() => 'https://backendrecipes.reimii.com', []);

  return { current, loading, error, related, backendBaseUrl };
}
