import React from "react";
import { useSavedRecipe } from "../../hooks";
import btn from "../ui/Button.module.css";
import s from "./SaveButton.module.css";

type Props = { recipeId: string };

const SaveButton: React.FC<Props> = ({ recipeId }) => {
  const { loading, label, ariaLabel, toggle } = useSavedRecipe(recipeId);

  return (
    <button
      type="button"
      className={`${btn.btn} ${btn.secondary} ${s.btn}`}
      onClick={toggle}
      disabled={loading}
      aria-busy={loading}
      aria-label={ariaLabel}
      title={ariaLabel}
    >
      {loading && <span className={s.spinner} aria-hidden="true" />}
      {label}
    </button>
  );
};

export default SaveButton;