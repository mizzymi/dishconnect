import React from "react";
import s from "./StarRatingEditor.module.css";

type Props = {
  activeThreshold: number;
  hoverEnabled: boolean;
  onEnter: (v: number) => void;
  onLeave: () => void;
  onRate: (v: number) => void;
  ariaLabel?: string;
};

const Stars: React.FC<Props> = ({
  activeThreshold,
  hoverEnabled,
  onEnter,
  onLeave,
  onRate,
  ariaLabel = "Valoración",
}) => {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className={s.group} role="radiogroup" aria-label={ariaLabel}>
      {stars.map((v) => {
        const active = activeThreshold >= v;
        const title = active ? `${v} estrellas` : `Valorar con ${v}★`;
        return (
          <button
            key={v}
            className={s.star}
            type="button"
            role="radio"
            aria-checked={active}
            aria-pressed={active}
            onMouseEnter={() => hoverEnabled && onEnter(v)}
            onMouseLeave={() => hoverEnabled && onLeave()}
            onClick={() => onRate(v)}
            title={title}
          >
            {active ? "★" : "☆"}
          </button>
        );
      })}
    </div>
  );
};

export default Stars;
