import React, { type Dispatch, type SetStateAction } from 'react';
import inputStyles from '../ui/Input.module.css';
import styles from './SearchAndToggle.module.css';

type Props = {
  showFilters: boolean;
  setShowFilters: Dispatch<SetStateAction<boolean>>;
  searchText: string;
  setSearchText: (val: string) => void;
};

const SearchAndToggle: React.FC<Props> = ({
  showFilters,
  setShowFilters,
  searchText,
  setSearchText,
}) => {
  return (
    <div className={styles.container}>
      <button
        type="button"
        onClick={() => setShowFilters(prev => !prev)}
        className={inputStyles.filterButton}
        aria-pressed={showFilters}
        aria-expanded={showFilters}
      >
        {showFilters ? 'Ocultar filtros' : 'Filtrar'}
      </button>

      <input
        type="text"
        placeholder="Buscar..."
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        className={`${inputStyles.input} ${styles.searchInput}`}
        aria-label="Buscar recetas"
      />
    </div>
  );
};

export default SearchAndToggle;
