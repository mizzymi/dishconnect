import { Controller, useFormContext } from 'react-hook-form';
import styles from './RHFFields.module.css';

type Props = { name: string; label: string; placeholder?: string; rows?: number };

export default function RHFTextAreaField({ name, label, placeholder, rows = 3 }: Props) {
  const { control, formState: { errors } } = useFormContext();
  const err = (errors as any)?.[name]?.message;
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{label}</h3>
      <Controller
        name={name}
        control={control}
        render={({ field }) => <textarea {...field} className={styles.textarea} placeholder={placeholder} rows={rows} />}
      />
      {err && <p className={styles.error}>{err}</p>}
    </section>
  );
}
