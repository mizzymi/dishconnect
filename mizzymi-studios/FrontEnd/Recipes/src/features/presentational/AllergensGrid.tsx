import styles from './AllergensGrid.module.css';

export type AllergenOption = { id: string; label: string; iconSrc: string };

type Props = {
  options: AllergenOption[];
  value: string[];
  onChange: (next: string[]) => void;
  label?: string;
};

export default function AllergensGrid({ options, value, onChange, label }: Props) {
  const toggle = (id: string, checked: boolean) => {
    if (checked) onChange([...value, id]);
    else onChange(value.filter(v => v !== id));
  };

  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{label ?? 'Alérgenos presentes'}</h3>
      <div className={styles.grid} role="group" aria-label="Alérgenos presentes">
        {options.map(a => (
          <label key={a.id} className={styles.item}>
            <input
              type="checkbox"
              checked={value.includes(a.id)}
              onChange={(e) => toggle(a.id, e.target.checked)}
              className={styles.checkbox}
              aria-label={a.label}
            />
            <img src={a.iconSrc} alt={a.label} className={styles.icon} />
            <span className={styles.name}>{a.label}</span>
          </label>
        ))}
      </div>
    </section>
  );
}
