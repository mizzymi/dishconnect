import styles from './StepsList.module.css';

type Props = { items: string[] };

export default function StepsList({ items }: Props) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <>
      <h3 className={styles.heading}>Pasos</h3>
      <ol className={styles.list}>
        {items.map((s, idx) => (<li key={idx}>{s}</li>))}
      </ol>
    </>
  );
}
