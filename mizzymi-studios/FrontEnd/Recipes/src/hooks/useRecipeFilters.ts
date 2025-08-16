import { useCallback, useMemo, useState } from "react";
import type { FiltersState } from "../types";

type Params = {
  initial?: Partial<FiltersState>;
  onApply?: (state: FiltersState) => void;
};

export function useRecipeFilters({ initial, onApply }: Params = {}) {
  const [showFilters, setShowFilters] = useState(false);

  const [difficultyFilter, setDifficultyFilter] = useState<string>(
    initial?.difficultyFilter ?? ""
  );
  const [maxStepsFilter, setMaxStepsFilter] = useState<string>(
    initial?.maxStepsFilter ?? ""
  );
  const [searchText, setSearchText] = useState<string>(
    initial?.searchText ?? ""
  );
  const [excludeAllergens, setExcludeAllergens] = useState<string[]>(
    initial?.excludeAllergens ?? []
  );

  const state: FiltersState = useMemo(
    () => ({
      difficultyFilter,
      maxStepsFilter,
      searchText,
      excludeAllergens,
    }),
    [difficultyFilter, maxStepsFilter, searchText, excludeAllergens]
  );

  const apply = useCallback(() => {
    onApply?.(state);
  }, [onApply, state]);

  const reset = useCallback(() => {
    setDifficultyFilter("");
    setMaxStepsFilter("");
    setSearchText("");
    setExcludeAllergens([]);
  }, []);

  return {
    // visibilidad
    showFilters,
    setShowFilters,

    // estado
    difficultyFilter,
    setDifficultyFilter,
    maxStepsFilter,
    setMaxStepsFilter,
    searchText,
    setSearchText,
    excludeAllergens,
    setExcludeAllergens,

    // acciones
    apply,
    reset,

    // snapshot útil
    state,
  };
}
