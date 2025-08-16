import { useEffect, useState } from 'react';
import api from '../api/axios';
import type { Recipe } from '../types';
import { useToast } from '../components';

type UseRecipesResult = {
  recipes: Recipe[];
  loading: boolean;
  error: string | null;
  reload: () => void;
};

export function useRecipes(): UseRecipesResult {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const toast = useToast();

  const fetchAll = () => {
    setLoading(true);
    setError(null);
    api.get('/recipes')
      .then(res => {
        const data = res.data;
        const list: Recipe[] = Array.isArray(data?.items) ? data.items
                           : Array.isArray(data) ? data
                           : [];
        setRecipes(list);
        if (!Array.isArray(data) && !Array.isArray(data?.items)) {
          console.error('Expected an array or items[] but got:', data);
        }
      })
      .catch(() => {
        setError('Error cargando recetas');
        toast.showToast('Error cargando recetas', 'error');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  return { recipes, loading, error, reload: fetchAll };
}
