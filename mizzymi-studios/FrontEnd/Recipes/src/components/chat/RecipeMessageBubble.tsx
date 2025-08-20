import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import s from './RecipeMessageBubble.module.css';

export default function RecipeMessageBubble({ recipe, mine, apiBase }: {
  recipe: { _id: string; title: string; imageUrl?: string; difficulty?: string; author?: { _id: string; username: string } | null };
  mine?: boolean;
  apiBase?: string;
}) {
  const UPLOADS_BASE = 'https://backendrecipes.reimii.com/uploads/';
  const navigate = useNavigate();
  const img = useMemo(() => {
    const raw = recipe.imageUrl?.trim() || '';
    if (!raw) return '';
    try {
      const u = new URL(raw);
      if (
        u.origin === 'https://backendrecipes.reimii.com' &&
        u.pathname.startsWith('/uploads/')
      ) {
        return u.href;
      }
      const parts = u.pathname.split('/').filter(Boolean);
      const fname = parts[parts.length - 1] || '';
      return fname ? `${UPLOADS_BASE}${fname}` : '';
    } catch {
      let path = raw.replace(/^https?:\/\//i, ''); 
      path = path.replace(/^.*uploads\//i, ''); 
      path = path.replace(/^\/+/, '');
      return `${UPLOADS_BASE}${path}`;
    }
  }, [recipe.imageUrl]);

  return (
    <div className={`${s.wrap} ${mine ? s.mine : s.their}`}>
      <button className={s.card} onClick={() => navigate(`/recipes/${recipe._id}`)}>
        {img ? <img className={s.thumb} src={img} alt={recipe.title} /> : <div className={s.ph} />}
        <div className={s.meta}>
          <div className={s.title}>{recipe.title}</div>
          <div className={s.sub}>
            {recipe.difficulty ? `Dificultad: ${recipe.difficulty}` : 'Receta'}
            {recipe.author?.username ? ` · @${recipe.author.username}` : ''}
          </div>
        </div>
      </button>
    </div>
  );
}