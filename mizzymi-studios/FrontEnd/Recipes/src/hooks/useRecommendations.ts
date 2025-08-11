import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './useRedux';
import { addNotInterested, fetchRecommendations, sendFeedback } from '../features/recipes/recommendationsSlice';
import type { FeedbackAction } from '../models/recipe';

export function useRecommendations() {
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector(s => s.recommendations);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchRecommendations());
  }, [status, dispatch]);

  const feedback = useCallback((recipeId: string, action: FeedbackAction, rating?: number) => {
    dispatch(sendFeedback({ recipeId, action, rating }));
  }, [dispatch]);

  const notInterested = useCallback((payload: { recipeId?: string; authorId?: string; tag?: string }) => {
    dispatch(addNotInterested(payload));
  }, [dispatch]);

  return { items, status, error, feedback, notInterested, refetch: () => dispatch(fetchRecommendations()) };
}
