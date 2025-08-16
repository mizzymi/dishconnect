import styles from './RecommendationsGrid.module.css';

type Card = { _id: string; title: string; difficulty?: string; imageUrl?: string };
type Props = {
  recipes: Card[];
  backendBaseUrl: string;
  onOpen: (id: string) => void;
};

export default function RecommendationsGrid({ recipes, backendBaseUrl, onOpen }: Props) {
  return (
    <div className={styles.grid}>
      {recipes.map((r) => (
        <article key={r._id} className={styles.card} onClick={() => onOpen(r._id)} role="button" tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(r._id)}>
          {r.imageUrl && (
            <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className={styles.img} />
          )}
          <h4 className={styles.title}>{r.title}</h4>
          <small className={styles.meta}>Dificultad: {r.difficulty}</small>
        </article>
      ))}
    </div>
  );
}
