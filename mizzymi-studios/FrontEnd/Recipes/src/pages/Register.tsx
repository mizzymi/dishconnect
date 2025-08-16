import { FormProvider } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import styles from '../features/presentational/AuthForm.module.css';
import { useRegisterForm } from '../hooks';
import { AuthFormLayout, RHFInput } from '../features';

export default function Register() {
  const { form, onSubmit, submitting } = useRegisterForm();
  const navigate = useNavigate();
  const password = form.watch('password');

  return (
    <FormProvider {...form}>
      <AuthFormLayout
        title="Registro"
        onSubmit={form.handleSubmit(onSubmit)}
        submitting={submitting}
        submitLabel="Registrarse"
        secondary={
          <button
            type="button"
            className={`${styles.btn} ${styles.linkBtn}`}
            onClick={() => navigate('/login')}
          >
            Quiero iniciar sesión
          </button>
        }
      >
        <RHFInput
          name="username"
          label="Nombre de usuario"
          placeholder="Nombre de usuario"
          autoComplete="username"
          rules={{ required: 'Nombre de usuario requerido' }}
        />
        <RHFInput
          name="email"
          label="Email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          rules={{
            required: 'Email requerido',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email inválido' },
          }}
        />
        <RHFInput
          name="password"
          label="Contraseña"
          type="password"
          placeholder="Contraseña"
          autoComplete="new-password"
          rules={{ required: 'Contraseña requerida' }}
        />
        <RHFInput
          name="confirmPassword"
          label="Confirmar contraseña"
          type="password"
          placeholder="Confirmar contraseña"
          autoComplete="new-password"
          rules={{
            required: 'Confirma tu contraseña',
            validate: (value: string) =>
              value === password || 'Las contraseñas no coinciden',
          }}
        />
      </AuthFormLayout>
    </FormProvider>
  );
}
