import { Controller, useFormContext } from 'react-hook-form';
import styles from '../presentational/AuthForm.module.css';

type Props = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  rules?: any;
  autoComplete?: string;
};

export default function RHFInput({
  name, label, type = 'text', placeholder, rules, autoComplete,
}: Props) {
  const { control, formState: { errors } } = useFormContext();
  const err = (errors as any)?.[name]?.message;

  return (
    <div className={styles.field}>
      <label className={styles.label}>{label}</label>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field }) => (
          <input
            {...field}
            type={type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            className={styles.input}
          />
        )}
      />
      {err && <p className={styles.error}>{err}</p>}
    </div>
  );
}
