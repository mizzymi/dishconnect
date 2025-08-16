import React from "react";
import s from "./LikeBar.module.css";
import FeedbackButton from "./FeedbackButton";
import { useRecipeFeedback } from "../../hooks";

type Props = {
  recipeId: string;
  initialLike?: boolean;
  initialDislike?: boolean;
  autoView?: boolean;
  onDisliked?: (recipeId: string) => void;
  disabled?: boolean;
};

const LikeBar: React.FC<Props> = ({ recipeId, initialLike, initialDislike, autoView = false, onDisliked, disabled = false }) => {
  const { liked, disliked, likeCount, dislikeCount, loading, isDisabled, toggleLike, toggleDislike } =
    useRecipeFeedback({ recipeId, initialLike, initialDislike, autoView, onDisliked, disabled });

  if (loading) return <div className="loader" />;

  return (
    <div className={s.container} aria-label="acciones de me gusta">
      <FeedbackButton
        active={liked}
        onClick={toggleLike}
        disabled={isDisabled}
        ariaPressed={liked}
        ariaLabel="Me gusta esta receta"
        title="Me gusta"
        iconSrc="/like.png"
        count={likeCount}
      />
      <FeedbackButton
        active={disliked}
        negative
        onClick={toggleDislike}
        disabled={isDisabled}
        ariaPressed={disliked}
        ariaLabel="No me gusta esta receta"
        title="No me gusta"
        iconSrc="/dislike.png"
        count={dislikeCount}
      />
    </div>
  );
};

export default LikeBar;
