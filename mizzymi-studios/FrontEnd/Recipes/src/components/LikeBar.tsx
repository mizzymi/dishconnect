import React, { useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '../hooks/useRedux';
import { sendFeedback } from '../features/recipes/recommendationsSlice';
import api from '../api/axios';

type Props = {
  recipeId: string;
  initialLike?: boolean;
  initialDislike?: boolean;
  autoView?: boolean;
  onDisliked?: (recipeId: string) => void;
  disabled?: boolean;
};

const LikeBar: React.FC<Props> = ({
  recipeId,
  initialLike,
  initialDislike,
  autoView = false,
  onDisliked,
  disabled = false,
}) => {
  const dispatch = useAppDispatch();
  const [liked, setLiked] = useState<boolean>(!!initialLike);
  const [disliked, setDisliked] = useState<boolean>(!!initialDislike);
  const [likeCount, setLikeCount] = useState<number>(0);
  const [dislikeCount, setDislikeCount] = useState<number>(0);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const viewedRef = useRef(false);

  useEffect(() => {
    let cancel = false;
    const needFetch = typeof initialLike !== 'boolean' || typeof initialDislike !== 'boolean';

    (async () => {
      try {
        const [meRes, statsRes] = await Promise.all([
          api.get(`/recommendations/me/feedback/${recipeId}`),
          api.get(`/recommendations/stats/${recipeId}`),
        ]);
        if (cancel) return;

        if (needFetch) {
          setLiked(!!meRes.data?.like);
          setDisliked(!!meRes.data?.dislike);
        }
        setLikeCount(statsRes.data.likes || 0);
        setDislikeCount(statsRes.data.dislikes || 0);
      } catch {
        // silencioso
      } finally {
        if (!cancel) setLoading(false);
      }
    })();

    return () => {
      cancel = true;
    };
  }, [recipeId, initialLike, initialDislike]);

  useEffect(() => {
    if (!autoView || viewedRef.current) return;
    viewedRef.current = true;
    dispatch(sendFeedback({ recipeId, action: 'view' })).catch(() => {});
  }, [autoView, dispatch, recipeId]);

  const doLike = async () => {
    if (pending || disabled) return;
    setPending(true);
    const prevLiked = liked;
    const prevDisliked = disliked;
    const prevLikeCount = likeCount;
    const prevDislikeCount = dislikeCount;

    const nextLiked = !liked;
    const nextDisliked = false;

    setLiked(nextLiked);
    setDisliked(nextDisliked);
    setLikeCount(prev => prev + (nextLiked ? 1 : -1));
    if (prevDisliked) setDislikeCount(prev => prev - 1);

    try {
      await dispatch(
        sendFeedback({
          recipeId,
          action: nextLiked ? 'like' : 'neutral',
        })
      ).unwrap();
    } catch {
      setLiked(prevLiked);
      setDisliked(prevDisliked);
      setLikeCount(prevLikeCount);
      setDislikeCount(prevDislikeCount);
    } finally {
      setPending(false);
    }
  };

  const doDislike = async () => {
    if (pending || disabled) return;
    setPending(true);
    const prevLiked = liked;
    const prevDisliked = disliked;
    const prevLikeCount = likeCount;
    const prevDislikeCount = dislikeCount;

    const nextDisliked = !disliked;
    const nextLiked = false;

    setLiked(nextLiked);
    setDisliked(nextDisliked);
    setDislikeCount(prev => prev + (nextDisliked ? 1 : -1));
    if (prevLiked) setLikeCount(prev => prev - 1);

    try {
      await dispatch(
        sendFeedback({
          recipeId,
          action: nextDisliked ? 'dislike' : 'neutral',
        })
      ).unwrap();
      if (nextDisliked) onDisliked?.(recipeId);
    } catch {
      setLiked(prevLiked);
      setDisliked(prevDisliked);
      setLikeCount(prevLikeCount);
      setDislikeCount(prevDislikeCount);
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return <div className="loader" />; // aquí puedes usar tu loader CSS
  }

  const isDisabled = pending || disabled;

  return (
    <div className="flexlaterl2" aria-label="acciones de me gusta">
      <div className="like-wrapper p-1">
        <button
          type="button"
          className={`btn-like${liked ? ' active' : ''}`}
          onClick={doLike}
          disabled={isDisabled}
          aria-pressed={liked}
          aria-label="Me gusta esta receta"
          title="Me gusta"
        >
          <img src="/like.png" alt="Like" />
        </button>
        <div className="like-count">{likeCount}</div>
      </div>

      <div className="like-wrapper p-1">
        <button
          type="button"
          className={`btn-like${disliked ? ' active-neg' : ''}`}
          onClick={doDislike}
          disabled={isDisabled}
          aria-pressed={disliked}
          aria-label="No me gusta esta receta"
          title="No me gusta"
        >
          <img src="/dislike.png" alt="Dislike" />
        </button>
        <div className="like-count">{dislikeCount}</div>
      </div>
    </div>
  );
};

export default LikeBar;
