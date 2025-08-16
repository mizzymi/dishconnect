import { useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch } from "./useRedux";
import { sendFeedback } from "../features/recipes/recommendationsSlice";
import api from "../api/axios";

type UseRecipeFeedbackParams = {
  recipeId: string;
  initialLike?: boolean;
  initialDislike?: boolean;
  autoView?: boolean;
  onDisliked?: (recipeId: string) => void;
  disabled?: boolean;
};

export function useRecipeFeedback({
  recipeId,
  initialLike,
  initialDislike,
  autoView = false,
  onDisliked,
  disabled = false,
}: UseRecipeFeedbackParams) {
  const dispatch = useAppDispatch();

  const [liked, setLiked] = useState<boolean>(!!initialLike);
  const [disliked, setDisliked] = useState<boolean>(!!initialDislike);
  const [likeCount, setLikeCount] = useState<number>(0);
  const [dislikeCount, setDislikeCount] = useState<number>(0);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);

  const viewedRef = useRef(false);

  // Carga de estado inicial: mi feedback + estadísticas
  useEffect(() => {
    let cancel = false;
    const needFetch =
      typeof initialLike !== "boolean" || typeof initialDislike !== "boolean";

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
        setLikeCount(statsRes.data?.likes || 0);
        setDislikeCount(statsRes.data?.dislikes || 0);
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

  // Auto "view"
  useEffect(() => {
    if (!autoView || viewedRef.current) return;
    viewedRef.current = true;
    dispatch(sendFeedback({ recipeId, action: "view" })).catch(() => {});
  }, [autoView, dispatch, recipeId]);

  const isDisabled = useMemo(() => pending || !!disabled, [pending, disabled]);

  const toggleLike = async () => {
    if (isDisabled) return;
    setPending(true);

    const prevLiked = liked;
    const prevDisliked = disliked;
    const prevLikeCount = likeCount;
    const prevDislikeCount = dislikeCount;

    const nextLiked = !liked;
    const nextDisliked = false;

    // optimistic
    setLiked(nextLiked);
    setDisliked(nextDisliked);
    setLikeCount((p) => p + (nextLiked ? 1 : -1));
    if (prevDisliked) setDislikeCount((p) => p - 1);

    try {
      await dispatch(
        sendFeedback({ recipeId, action: nextLiked ? "like" : "neutral" })
      ).unwrap();
    } catch {
      // rollback
      setLiked(prevLiked);
      setDisliked(prevDisliked);
      setLikeCount(prevLikeCount);
      setDislikeCount(prevDislikeCount);
    } finally {
      setPending(false);
    }
  };

  const toggleDislike = async () => {
    if (isDisabled) return;
    setPending(true);

    const prevLiked = liked;
    const prevDisliked = disliked;
    const prevLikeCount = likeCount;
    const prevDislikeCount = dislikeCount;

    const nextDisliked = !disliked;
    const nextLiked = false;

    // optimistic
    setLiked(nextLiked);
    setDisliked(nextDisliked);
    setDislikeCount((p) => p + (nextDisliked ? 1 : -1));
    if (prevLiked) setLikeCount((p) => p - 1);

    try {
      await dispatch(
        sendFeedback({ recipeId, action: nextDisliked ? "dislike" : "neutral" })
      ).unwrap();
      if (nextDisliked) onDisliked?.(recipeId);
    } catch {
      // rollback
      setLiked(prevLiked);
      setDisliked(prevDisliked);
      setLikeCount(prevLikeCount);
      setDislikeCount(prevDislikeCount);
    } finally {
      setPending(false);
    }
  };

  return {
    // state
    liked,
    disliked,
    likeCount,
    dislikeCount,
    loading,
    pending,
    isDisabled,
    // actions
    toggleLike,
    toggleDislike,
  };
}
