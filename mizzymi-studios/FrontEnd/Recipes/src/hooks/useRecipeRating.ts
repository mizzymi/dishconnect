import { useEffect, useState } from "react";
import api from "../api/axios";

type Options = {
  initialAvg?: number;
  initialCount?: number;
};

export function useRecipeRating(recipeId: string, opts: Options = {}) {
  const { initialAvg = 0, initialCount = 0 } = opts;

  const [avg, setAvg] = useState<number>(initialAvg);
  const [count, setCount] = useState<number>(initialCount);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!recipeId) return;
    let mounted = true;

    (async () => {
      try {
        const res = await api.get(`/recipes/${recipeId}/ratings`);
        if (!mounted) return;

        setAvg(res.data?.avgRating ?? initialAvg);
        setCount(res.data?.ratingsCount ?? initialCount);
      } catch {
      } finally {
        if (mounted) setLoaded(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [recipeId, initialAvg, initialCount]);

  return {
    avg,
    count,
    loaded,
    hasRatings: count > 0,
  };
}
