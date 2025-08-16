import { useState, type FC } from "react";
import Select, { components, type OptionProps, type MultiValue } from "react-select";
import { ALLERGENS } from "../constants/allergens"; // 📌 lista { id, es }

interface FiltrosProps {
  difficultyFilter: string;
  setDifficultyFilter: (val: string) => void;
  maxStepsFilter: string;
  setMaxStepsFilter: (val: string) => void;
  searchText: string;
  setSearchText: (val: string) => void;
  excludeAllergens: string[];
  setExcludeAllergens: (val: string[]) => void;
  onApply: () => void; // 📌 nuevo prop para el botón
}

interface TagOption {
  value: string;
  label: string;
}

const CustomOption: FC<OptionProps<TagOption, true>> = (props) => {
  return (
    <components.Option {...props}>
      <div>{props.data.label}</div>
    </components.Option>
  );
};

export function FiltrosComponent({
  difficultyFilter,
  setDifficultyFilter,
  maxStepsFilter,
  setMaxStepsFilter,
  searchText,
  setSearchText,
  excludeAllergens,
  setExcludeAllergens,
  onApply,
}: FiltrosProps) {
  const [showFilters, setShowFilters] = useState(false);

  const difficulties = ["Fácil", "Media", "Difícil"];

  const allergenOptions: TagOption[] = ALLERGENS.map((a) => ({
    value: a.id,
    label: a.es,
  }));

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <button
          onClick={() => setShowFilters((prev) => !prev)}
          className="Filtrarinput"
        >
          {showFilters ? "Ocultar filtros" : "Filtrar"}
        </button>
        <input
          type="text"
          placeholder="Buscar..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="input"
          style={{ flex: 1, minWidth: 150 }}
        />
      </div>

      {showFilters && (
        <div className="filter">
          <div className="flex">
            <label>Filtrar dificultad:</label>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="input"
            >
              <option value="">Todas las dificultades</option>
              {difficulties.map((d) => (
                <option key={d} value={d}>
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex">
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
              className="input"
            />
          </div>

          <div className="flex">
            <label>Excluir alérgenos:</label>
            <Select
              isMulti
              options={allergenOptions}
              value={allergenOptions.filter(opt =>
                excludeAllergens.includes(opt.value)
              )}
              onChange={(selected: MultiValue<TagOption>) =>
                setExcludeAllergens(selected.map(s => s.value))
              }
              components={{ Option: CustomOption }}
              placeholder="Seleccionar alérgenos a excluir"
            />
          </div>

          {/* 📌 Botón de aplicar filtros */}
          <div className="apply" style={{ margin: "0 0 1rem", textAlign: "right" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onApply}
            >
              Aplicar filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
