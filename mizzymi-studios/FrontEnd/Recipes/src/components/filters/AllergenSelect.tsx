import React from "react";
import Select, { type MultiValue } from "react-select";
import CustomOption from "./CustomOption";
import type { TagOption } from "../../types/filters";
import { ALLERGENS } from "../../constants/allergens";

type Props = {
  excludeAllergens: string[];
  setExcludeAllergens: (val: string[]) => void;
  placeholder?: string;
};

const AllergenSelect: React.FC<Props> = ({
  excludeAllergens,
  setExcludeAllergens,
  placeholder = "Seleccionar alérgenos a excluir",
}) => {
  const allergenOptions: TagOption[] = ALLERGENS.map((a) => ({
    value: a.id,
    label: a.es,
  }));

  return (
    <Select
      isMulti
      options={allergenOptions}
      value={allergenOptions.filter((opt) => excludeAllergens.includes(opt.value))}
      onChange={(selected: MultiValue<TagOption>) =>
        setExcludeAllergens(selected.map((s) => s.value))
      }
      components={{ Option: CustomOption }}
      placeholder={placeholder}
    />
  );
};

export default AllergenSelect;
