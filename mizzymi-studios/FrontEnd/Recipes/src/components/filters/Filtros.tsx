import React from "react";
import SearchAndToggle from "./SearchAndToggle";
import AllergenSelect from "./AllergenSelect";
import s from "./Filtros.module.css";
import btn from "../ui/Button.module.css";

type Props = {
  showFilters: boolean;
  setShowFilters: React.Dispatch<React.SetStateAction<boolean>>;
  difficultyFilter: string;
  setDifficultyFilter: (val: string) => void;
  maxStepsFilter: string;
  setMaxStepsFilter: (val: string) => void;
  searchText: string;
  setSearchText: (val: string) => void;
  excludeAllergens: string[];
  setExcludeAllergens: (val: string[]) => void;
  onApply: () => void;
};

const difficulties = ["Fácil", "Media", "Difícil"];

const Filtros: React.FC<Props> = ({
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
}) => {
  return (
    <div className={s.container}>
      <SearchAndToggle
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        searchText={searchText}
        setSearchText={setSearchText}
      />

      {showFilters && (
        <div className={s.filterGrid}>
          <div className={s.row}>
            <label>Filtrar dificultad:</label>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className={s.select}
              aria-label="Filtrar por dificultad"
            >
              <option value="">Todas las dificultades</option>
              {difficulties.map((d) => (
                <option key={d} value={d}>
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className={s.row}>
            <label>Filtrar pasos máximos:</label>
            <input
              type="number"
              min={0}
              value={maxStepsFilter}
              onChange={(e) => {
                let val = e.target.value;
                if (val === "0") val = "";
                if (val === "" || /^[1-9][0-9]*$/.test(val)) {
                  setMaxStepsFilter(val);
                }
              }}
              placeholder="Máximo pasos"
              className={s.input}
              aria-label="Filtrar por número máximo de pasos"
            />
          </div>

          <div className={s.row}>
            <label>Excluir alérgenos:</label>
            <AllergenSelect
              excludeAllergens={excludeAllergens}
              setExcludeAllergens={setExcludeAllergens}
            />
          </div>

          <div className={s.apply}>
            <button type="button" className={`${btn.btn} ${btn.primary}`} onClick={onApply}>
              Aplicar filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Filtros;
