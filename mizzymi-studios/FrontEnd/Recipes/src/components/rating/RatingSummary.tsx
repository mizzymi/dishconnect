import React from "react";
import s from "./StarRatingEditor.module.css";

type Props = { count: number; avg: number };

const RatingSummary: React.FC<Props> = ({ count, avg }) => {
  return (
    <small className={s.summary}>
      ({count}) {avg.toFixed(2)} / 5
    </small>
  );
};

export default RatingSummary;
