import React from "react";
import { useRatingEditor } from "../../hooks";
import Stars from "./Stars";
import RatingSummary from "./RatingSummary";
import s from "./StarRatingEditor.module.css";

type Props = {
  recipeId: string;
  initialAvg?: number;
  initialMine?: number | null;
  onUpdate?: (stats: { avgRating: number; ratingsCount: number; mineRating?: number }) => void;
  ariaLabel?: string;
};

const StarRatingEditor: React.FC<Props> = ({
  recipeId,
  initialAvg = 0,
  initialMine = null,
  onUpdate,
  ariaLabel = "Valoración",
}) => {
  const {
    avg,
    count,
    activeThreshold,
    hoverEnabled,
    titleText,
    onStarEnter,
    onStarLeave,
    onRate,
  } = useRatingEditor(recipeId, { initialAvg, initialMine, onUpdate });

  return (
    <div className={s.container}>
      <p className={s.title}>{titleText}</p>

      <Stars
        activeThreshold={activeThreshold}
        hoverEnabled={hoverEnabled}
        onEnter={onStarEnter}
        onLeave={onStarLeave}
        onRate={onRate}
        ariaLabel={ariaLabel}
      />

      <RatingSummary count={count} avg={avg} />
    </div>
  );
};

export default StarRatingEditor;
