import { Controller, useFormContext } from 'react-hook-form';
import styles from './RHFFields.module.css';

type Props = { name: string; label: string; placeholder?: string; };

export default function RHFTextField({ name, label, placeholder }: Props) {
  const { control, formState: { errors } } = useFormContext();
  const err = (errors as any)?.[name]?.message;
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{label}</h3>
      <Controller
        name={name}
        control={control}
        render={({ field }) => <input {...field} className={styles.input} placeholder={placeholder} />}
      />
      {err && <p className={styles.error}>{err}</p>}
    </section>
  );
}
