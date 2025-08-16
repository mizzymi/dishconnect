import styles from './AuthForm.module.css';

type Props = {
  title: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  children: React.ReactNode;
  submitting?: boolean;
  submitLabel: string;
  secondary?: React.ReactNode;
};

export default function AuthFormLayout({
  title, onSubmit, children, submitting, submitLabel, secondary,
}: Props) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      <h2 className={styles.title}>{title}</h2>
      {children}
      <div className={styles.actions}>
        {secondary}
        <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={submitting}>
          {submitting ? 'Procesando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
