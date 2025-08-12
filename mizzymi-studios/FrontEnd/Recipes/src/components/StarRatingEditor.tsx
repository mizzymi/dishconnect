import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

type Props = {
  recipeId: string;
  initialAvg?: number;                 // solo para el texto "(count) avg/5"
  initialMine?: number | null;         // <-- tu nota al cargar (4, 5, etc.) o null
  onUpdate?: (stats: { avgRating: number; ratingsCount: number; mineRating?: number }) => void;
};

export default function StarRatingEditor({ recipeId, initialAvg = 0, initialMine = null, onUpdate }: Props) {
  const [avg, setAvg] = useState<number>(initialAvg);
  const [count, setCount] = useState<number>(0);
  const [mine, setMine] = useState<number | null>(initialMine); // <-- arranca con tu nota
  const [hover, setHover] = useState<number | null>(null);
  const [hoverEnabled, setHoverEnabled] = useState<boolean>(true);
  const toast = useToast();

  // Desactivar hover en pantallas pequeñas
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 599px)');
    const update = () => setHoverEnabled(!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Si cambian props (p.ej. navegaste a otra receta)
  useEffect(() => {
    setAvg(initialAvg || 0);
    setMine(initialMine ?? null);
  }, [recipeId, initialAvg, initialMine]);

  // Cargar stats (si tu /ratings no devuelve tu nota, esto no pisa initialMine)
  useEffect(() => {
    api.get(`/recipes/${recipeId}/ratings`).then(res => {
      setAvg(res.data.avgRating || 0);
      setCount(res.data.ratingsCount || 0);
      const mineFromApi = res.data.mine ?? res.data.mineRating ?? res.data.userRating;
      if (mineFromApi !== undefined) setMine(mineFromApi); // solo si viene definido
    }).catch(() => {});
  }, [recipeId]);

  const handleRate = async (value: number) => {
    if (mine === value) {
      toast.showToast(`Esta receta ya estaba valorada con ${value}★ por ti`, 'info');
      return;
    }
    const prevMine = mine;
    setMine(value); // optimista

    try {
      const res = await api.post(`/recipes/${recipeId}/rate`, { value });
      setAvg(res.data.avgRating);
      setCount(res.data.ratingsCount);
      if (res.data.mineRating !== undefined) setMine(res.data.mineRating);
      onUpdate?.(res.data);
      toast.showToast(`Has valorado con ${value}★`, 'success');
    } catch (e: any) {
      setMine(prevMine ?? null);
      const status = e?.response?.status;
      if (status === 401 || status === 403) toast.showToast('Inicia sesión para valorar', 'error');
      else toast.showToast(e?.response?.data?.message || 'Error al valorar', 'error');
    }
  };

  const stars = [1, 2, 3, 4, 5];
  const activeThreshold = (hoverEnabled ? hover : null) ?? mine ?? 0;

  const titleText =
    (hoverEnabled && hover) ? `Valorar con ${hover}★`
    : mine ? `Has valorado con ${mine}★`
    : 'Valorar';

  return (
    <div className="stars">
      <p className="width300">{titleText}</p>
      <div className="stars__icons" role="radiogroup" aria-label="Valoración">
        {stars.map((s) => (
          <button
            key={s}
            className="star btn-ghost"
            type="button"
            role="radio"
            aria-checked={activeThreshold >= s}
            aria-pressed={activeThreshold >= s}
            onMouseEnter={() => hoverEnabled && setHover(s)}
            onMouseLeave={() => hoverEnabled && setHover(null)}
            onClick={() => handleRate(s)}
            title={mine ? `${s} estrellas` : `Valorar con ${s}★`}
          >
            {activeThreshold >= s ? '★' : '☆'}
          </button>
        ))}
        <small className="stars__summary">({count}) {avg.toFixed(2)} / 5</small>
      </div>
      
    </div>
  );
}
