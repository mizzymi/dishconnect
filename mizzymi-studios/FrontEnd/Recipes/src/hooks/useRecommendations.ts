import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './useRedux';
import {
  fetchRecommendations,
  sendFeedback,
  addNotInterested,
} from '../features';
import type { FeedbackAction, NotInterestedPayload } from '../types';

export function useRecommendations() {
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector((s) => s.recommendations);

  useEffect(() => {
    if (status === 'idle') {
      void dispatch(fetchRecommendations());
    }
  }, [status, dispatch]);

  const feedback = useCallback(
    (recipeId: string, action: FeedbackAction, rating?: number) => {
      if (action === 'rate') {
        if (typeof rating !== 'number') {
          console.warn('[useRecommendations] rating es obligatorio cuando action="rate"');
          return;
        }
        void dispatch(sendFeedback({ recipeId, action: 'rate', rating }));
      } else {
        void dispatch(sendFeedback({ recipeId, action }));
      }
    },
    [dispatch]
  );

  const notInterested = useCallback(
    (payload: NotInterestedPayload) => {
      void dispatch(addNotInterested(payload));
    },
    [dispatch]
  );

  const refetch = useCallback(() => {
    void dispatch(fetchRecommendations());
  }, [dispatch]);

  return { items, status, error, feedback, notInterested, refetch };
}