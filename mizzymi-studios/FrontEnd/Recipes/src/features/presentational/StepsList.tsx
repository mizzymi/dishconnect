import styles from './StepsList.module.css';

type Props = {
  steps: string[];
  onChange: (next: string[]) => void;
  label?: string;
};

export default function StepsList({ steps, onChange, label }: Props) {
  const update = (idx: number, text: string) => {
    const next = [...steps]; next[idx] = text; onChange(next);
  };
  const add = () => onChange([...steps, '']);
  const remove = (idx: number) => onChange(steps.filter((_, i) => i !== idx));

  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{label ?? 'Pasos *'}</h3>
      {steps.map((t, i) => (
        <div key={i} className={styles.row}>
          <textarea
            className={styles.textarea}
            rows={2}
            placeholder={`Paso ${i + 1}`}
            value={t}
            onChange={(e) => update(i, e.target.value)}
          />
          <button type="button" className={`${styles.btn} ${styles.secondary}`} onClick={() => remove(i)}>
            Eliminar
          </button>
        </div>
      ))}
      <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={add}>
        Añadir Paso
      </button>
    </section>
  );
}
