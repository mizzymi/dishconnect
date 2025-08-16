import { FormProvider } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import styles from '../features/presentational/AuthForm.module.css';
import { useLoginForm } from '../hooks';
import { AuthFormLayout, RHFInput } from '../features';

export default function Login() {
  const { form, onSubmit, submitting } = useLoginForm();
  const navigate = useNavigate();

  return (
    <FormProvider {...form}>
      <AuthFormLayout
        title="Iniciar sesión"
        onSubmit={form.handleSubmit(onSubmit)}
        submitting={submitting}
        submitLabel="Iniciar sesión"
        secondary={
          <button
            type="button"
            className={`${styles.btn} ${styles.linkBtn}`}
            onClick={() => navigate('/register')}
          >
           Me quiero Registrar
          </button>
        }
      >
        <RHFInput
          name="email"
          label="Email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          rules={{ required: 'Email requerido' }}
        />
        <RHFInput
          name="password"
          label="Contraseña"
          type="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          rules={{ required: 'Contraseña requerida' }}
        />
      </AuthFormLayout>
    </FormProvider>
  );
}
