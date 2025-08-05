import { useState, type FC } from "react";
import Select, { components, type OptionProps } from "react-select";

interface FiltrosProps {
  difficultyFilter: string;
  setDifficultyFilter: (val: string) => void;
  maxStepsFilter: string;
  setMaxStepsFilter: (val: string) => void;
  tagFilter: string[];
  setTagFilter: (vals: string[]) => void;
  searchText: string;
  setSearchText: (val: string) => void;
  allTags: string[];
}

interface TagOption {
  value: string;
  label: string;
}

const CustomOption: FC<OptionProps<TagOption, true>> = (props) => {
  return (
    <components.Option className="input" {...props}>
      <div>{props.data.label}</div>
    </components.Option>
  );
};

export function FiltrosComponent({
  difficultyFilter,
  setDifficultyFilter,
  maxStepsFilter,
  setMaxStepsFilter,
  tagFilter,
  setTagFilter,
  searchText,
  setSearchText,
  allTags,
}: FiltrosProps) {
  const [showFilters, setShowFilters] = useState(false);

  const difficulties = ["Fácil", "Media", "Difícil"];
  const tagOptions = allTags.map((tag) => ({ value: tag, label: tag }));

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
        <button onClick={() => setShowFilters((prev) => !prev)} className="Filtrarinput">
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
            <label>Filtrar por etiquetas:</label>
            <Select
              options={tagOptions}
              isMulti
              components={{ Option: CustomOption }}
              onChange={(selected) => {
                const values = selected ? selected.map((s) => s.value) : [];
                setTagFilter(values);
              }}
              value={tagOptions.filter((option) => tagFilter.includes(option.value))}
              placeholder="Selecciona etiquetas..."
            />
          </div>
        </div>
      )}
    </div>
  );
}
