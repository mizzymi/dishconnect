import React from "react";
import { useRecipeRating } from "../../hooks/useRecipeRating";
import s from "./StarRating.module.css";

type Props = {
  recipeId: string;
  initialAvg?: number;
  initialCount?: number;
  ariaLabel?: string;
};

const StarRating: React.FC<Props> = ({
  recipeId,
  initialAvg = 0,
  initialCount = 0,
  ariaLabel = "Valoración media",
}) => {
  const { avg, count, loaded } = useRecipeRating(recipeId, {
    initialAvg,
    initialCount,
  });

  if (loaded && count === 0) {
    return (
      <div className={s.container} aria-label={ariaLabel}>
        <small className={s.summary}>Todavía no han valorado esta receta</small>
      </div>
    );
  }

  return (
    <div className={s.container} aria-label={ariaLabel}>
      <small className={s.summary}>
        <span className={s.star} role="img" aria-hidden="true">★</span>
        {avg.toFixed(2)}
        {count > 0 ? ` (${count})` : ""}
      </small>
    </div>
  );
};

export default StarRating;
