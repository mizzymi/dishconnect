import styles from './ImageUpload.module.css';

type Props = {
  value: File | null;
  onChange: (file: File | null) => void;
  label?: string;
};

export default function ImageUpload({ value, onChange, label }: Props) {
  return (
    <section className={styles.section}>
      <label className={styles.label}>{label ?? 'Imagen (opcional)'}</label>
      <input
        type="file"
        accept="image/*"
        className={styles.file}
        onChange={(e) => onChange(e.target.files?.[0] || null)}
        aria-label="Subir imagen"
      />
    </section>
  );
}
