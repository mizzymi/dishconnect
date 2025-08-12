import { useEffect, useState } from 'react';
import api from '../api/axios';

type Props = {
  recipeId: string;
  initialAvg?: number;
  initialCount?: number;
  ariaLabel?: string;
};

export default function StarRating({
  recipeId,
  initialAvg = 0,
  initialCount = 0,
  ariaLabel = 'Valoración media'
}: Props) {
  const [avg, setAvg] = useState<number>(initialAvg);
  const [count, setCount] = useState<number>(initialCount);

  useEffect(() => {
    if (!recipeId) return;
    api.get(`/recipes/${recipeId}/ratings`).then(res => {
      setAvg(res.data.avgRating ?? initialAvg);
      setCount(res.data.ratingsCount ?? initialCount);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId]);

  const stars = [1, 2, 3, 4, 5];
  const activeThreshold = Math.round(avg); // rellena por promedio

  return (
    <div className="stars" aria-label={ariaLabel}>
      <div className="stars__icons" role="img" aria-hidden={false} title={`${avg.toFixed(2)} / 5`}>
        {stars.map((s) => (
          <span
            key={s}
            className="star"
            aria-hidden={activeThreshold >= s ? 'false' : 'true'}
          >
            {activeThreshold >= s ? '★' : '☆'}
          </span>
        ))}
      </div>
      <small className="stars__summary">
        ({count}) {avg.toFixed(2)} / 5
      </small>
    </div>
  );
}
