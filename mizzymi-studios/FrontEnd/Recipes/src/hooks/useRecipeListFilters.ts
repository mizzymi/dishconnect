import { useCallback, useEffect, useState } from 'react';
import type { Recipe } from '../types';

type FiltersSnapshot = {
  difficultyFilter: string;
  maxStepsFilter: string;  
  tagFilter: string[];     
  excludeAllergens: string[];
  searchText: string;
};

type Args = {
  base: Recipe[];
  storageKey?: string;
  autoApplySaved?: boolean;
};

function tagsToStrings(tags: Recipe['tags']): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t: any) => (typeof t === 'string' ? t : t?.name ?? ''))
    .filter(Boolean);
}

function runFilter(list: Recipe[], s: FiltersSnapshot): Recipe[] {
  return list.filter((r) => {
    const matchesDifficulty = s.difficultyFilter ? r.difficulty === s.difficultyFilter : true;

    const matchesMaxSteps = s.maxStepsFilter === '' || r.steps.length <= Number(s.maxStepsFilter);

    const recipeTags = tagsToStrings(r.tags);
    const matchesTags = s.tagFilter.length === 0 || recipeTags.some((name) => s.tagFilter.includes(name));

    const matchesAllergens =
      s.excludeAllergens.length === 0 ||
      !s.excludeAllergens.some((all) => (r.allergens || []).includes(all));

    const haystack = `${(r.title || '').toLowerCase()} ${(r.description || '').toLowerCase()}`;
    const matchesSearch = s.searchText === '' || haystack.includes(s.searchText.toLowerCase());

    return (
      matchesDifficulty &&
      matchesMaxSteps &&
      matchesTags &&
      matchesAllergens &&
      matchesSearch
    );
  });
}

export function useRecipeListFilters({
  base,
  storageKey = 'recipeListFilters:v1',
  autoApplySaved = true,
}: Args) {
  const [filtered, setFiltered] = useState<Recipe[]>(base);

  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [maxStepsFilter, setMaxStepsFilter]     = useState<string>('');
  const [tagFilter, setTagFilter]               = useState<string[]>([]);
  const [excludeAllergens, setExcludeAllergens] = useState<string[]>([]);
  const [searchText, setSearchText]             = useState<string>('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setFiltered(base);
        return;
      }
      const saved: FiltersSnapshot = JSON.parse(raw);
      setDifficultyFilter(saved.difficultyFilter ?? '');
      setMaxStepsFilter(saved.maxStepsFilter ?? '');
      setTagFilter(saved.tagFilter ?? []);
      setExcludeAllergens(saved.excludeAllergens ?? []);
      setSearchText(saved.searchText ?? '');

      setFiltered(autoApplySaved ? runFilter(base, saved) : base);
    } catch {
      setFiltered(base);
    }
  }, [storageKey, autoApplySaved, base]);

  useEffect(() => {
    const snapshot: FiltersSnapshot = {
      difficultyFilter,
      maxStepsFilter,
      tagFilter,
      excludeAllergens,
      searchText,
    };
    setFiltered(runFilter(base, snapshot));
  }, [base]); 

  const apply = useCallback(() => {
    const snapshot: FiltersSnapshot = {
      difficultyFilter,
      maxStepsFilter,
      tagFilter,
      excludeAllergens,
      searchText,
    };
    // persistir
    try {
      localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {}
    // filtrar
    setFiltered(runFilter(base, snapshot));
  }, [
    base,
    difficultyFilter,
    maxStepsFilter,
    tagFilter,
    excludeAllergens,
    searchText,
    storageKey,
  ]);

  const reset = useCallback(() => {
    setDifficultyFilter('');
    setMaxStepsFilter('');
    setTagFilter([]);
    setExcludeAllergens([]);
    setSearchText('');
    setFiltered(base);
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  }, [base, storageKey]);

  return {
    filtered,
    difficultyFilter, setDifficultyFilter,
    maxStepsFilter, setMaxStepsFilter,
    tagFilter, setTagFilter,             
    excludeAllergens, setExcludeAllergens,
    searchText, setSearchText,
    apply, reset,
  };
}
