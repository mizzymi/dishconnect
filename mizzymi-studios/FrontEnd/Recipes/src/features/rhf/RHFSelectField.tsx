import { Controller, useFormContext } from 'react-hook-form';
import styles from './RHFFields.module.css';

type Option = { value: string; label: string };
type Props = { name: string; label: string; options: Option[] };

export default function RHFSelectField({ name, label, options }: Props) {
  const { control, formState: { errors } } = useFormContext();
  const err = (errors as any)?.[name]?.message;
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{label}</h3>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <select {...field} className={styles.select}>
            {options.map(o => (<option key={o.value} value={o.value}>{o.label}</option>))}
          </select>
        )}
      />
      {err && <p className={styles.error}>{err}</p>}
    </section>
  );
}
