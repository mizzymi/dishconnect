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
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!recipeId) return;
    api
      .get(`/recipes/${recipeId}/ratings`)
      .then(res => {
        setAvg(res.data.avgRating ?? initialAvg);
        setCount(res.data.ratingsCount ?? initialCount);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId]);

  // Si ya cargó y no hay valoraciones, muestra el mensaje
  if (loaded && count === 0) {
    return (
      <div className="stars" aria-label={ariaLabel}>
        <small className="stars__summary">Todavía no han valorado esta receta</small>
      </div>
    );
  }

  return (
    <div className="stars" aria-label={ariaLabel}>
      <small className="stars__summary">
        <span className="star" role="img" aria-hidden="true">★</span>
        {avg.toFixed(2)}{count > 0 ? ` (${count})` : ''}
      </small>
    </div>
  );
}
