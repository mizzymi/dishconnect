import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

type Props = {
  recipeId: string;
  initialAvg?: number;
  onUpdate?: (stats: { avgRating: number; ratingsCount: number }) => void;
};

export default function StarRating({ recipeId, initialAvg = 0, onUpdate }: Props) {
  const [avg, setAvg] = useState<number>(initialAvg);
  const [count, setCount] = useState<number>(0);
  const [hover, setHover] = useState<number | null>(null);
  const [mine, setMine] = useState<number | null>(null);
  const toast = useToast();

  useEffect(() => {
    api.get(`/recipes/${recipeId}/ratings`).then(res => {
      setAvg(res.data.avgRating || 0);
      setCount(res.data.ratingsCount || 0);
    }).catch(() => {});
  }, [recipeId]);

  const handleRate = async (value: number) => {
    try {
      const res = await api.post(`/recipes/${recipeId}/rate`, { value });
      setAvg(res.data.avgRating);
      setCount(res.data.ratingsCount);
      setMine(value);
      onUpdate?.(res.data);
      toast.showToast(`Has valorado con ${value}★`, 'success');
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 403) {
        toast.showToast('Inicia sesión para valorar', 'error');
      } else {
        toast.showToast(e?.response?.data?.message || 'Error al valorar', 'error');
      }
    }
  };

  const stars = [1, 2, 3, 4, 5];
  const activeThreshold = hover ?? mine ?? Math.round(avg);

  return (
    <div className="stars">
      <div className="stars__icons" role="radiogroup" aria-label="Valoración">
        {stars.map((s) => (
          <button
            key={s}
            className="star btn-ghost"
            type="button"
            role="radio"
            aria-checked={activeThreshold >= s}
            aria-pressed={activeThreshold >= s}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(null)}
            onClick={() => handleRate(s)}
            title={`${s} estrellas`}
          >
            {activeThreshold >= s ? '★' : '☆'}
          </button>
        ))}
      </div>
      <small className="stars__summary">({count}) {avg.toFixed(2)} / 5</small>
    </div>
  );
}
