import React, { useState } from 'react';
import Filtros from './Filtros';
import styles from './RecipesFiltersContainer.module.css';
import btn from '../ui/Button.module.css';

export type RecipesFiltersContainerProps = {
  showFilters?: boolean;
  setShowFilters?: React.Dispatch<React.SetStateAction<boolean>>;
  difficultyFilter: string;
  setDifficultyFilter: React.Dispatch<React.SetStateAction<string>>;
  maxStepsFilter: string;
  setMaxStepsFilter: React.Dispatch<React.SetStateAction<string>>;
  searchText: string;
  setSearchText: (val: string) => void;
  excludeAllergens: string[];
  setExcludeAllergens: (val: string[]) => void;
  onApply: () => void;
  onReset?: () => void;
};

export default function RecipesFiltersContainer({
  showFilters,
  setShowFilters,
  difficultyFilter,
  setDifficultyFilter,
  maxStepsFilter,
  setMaxStepsFilter,
  searchText,
  setSearchText,
  excludeAllergens,
  setExcludeAllergens,
  onApply,
  onReset,
}: RecipesFiltersContainerProps) {
  const [internalShow, setInternalShow] = useState(false);
  const isControlled = typeof showFilters === 'boolean' && typeof setShowFilters === 'function';
  const _showFilters = isControlled ? (showFilters as boolean) : internalShow;
  const _setShowFilters = isControlled ? (setShowFilters as React.Dispatch<React.SetStateAction<boolean>>) : setInternalShow;

  return (
    <div className={styles.container}>
      <Filtros
        showFilters={_showFilters}
        setShowFilters={_setShowFilters}
        difficultyFilter={difficultyFilter}
        setDifficultyFilter={setDifficultyFilter}
        maxStepsFilter={maxStepsFilter}
        setMaxStepsFilter={setMaxStepsFilter}
        searchText={searchText}
        setSearchText={setSearchText}
        excludeAllergens={excludeAllergens}
        setExcludeAllergens={setExcludeAllergens}
        onApply={onApply}
      />

      <div className={styles.actionsRight}>
        <button type="button" className={btn.small} onClick={onReset}>
          Limpiar filtros
        </button>
      </div>
    </div>
  );
}
