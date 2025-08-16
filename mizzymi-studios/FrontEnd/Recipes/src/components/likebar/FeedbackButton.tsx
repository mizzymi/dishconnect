import React from "react";
import s from "./LikeBar.module.css";

type Props = {
  active: boolean;
  negative?: boolean;
  onClick: () => void;
  disabled?: boolean;
  ariaPressed?: boolean;
  ariaLabel: string;
  title: string;
  iconSrc: string;
  count?: number;
};

const FeedbackButton: React.FC<Props> = ({
  active, negative = false, onClick, disabled, ariaPressed, ariaLabel, title, iconSrc, count = 0,
}) => {
  return (
    <div className={s.likeWrapper}>
      <button
        type="button"
        className={`${s.btnLike} ${active ? (negative ? s.activeNeg : s.active) : ""}`}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={ariaPressed}
        aria-label={ariaLabel}
        title={title}
      >
        <img src={iconSrc} alt={title} />
      </button>
      <div className={s.likeCount}>{count}</div>
    </div>
  );
};

export default FeedbackButton;
