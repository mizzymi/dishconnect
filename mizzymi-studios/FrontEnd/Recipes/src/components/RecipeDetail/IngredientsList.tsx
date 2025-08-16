import styles from './IngredientsList.module.css';

type Props = { items: string[] };

export default function IngredientsList({ items }: Props) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <>
      <h3 className={styles.heading}>Ingredientes</h3>
      <ul className={styles.list}>
        {items.map((ing, idx) => (<li key={idx}>{ing}</li>))}
      </ul>
    </>
  );
}
