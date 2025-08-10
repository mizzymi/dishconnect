import { useForm, Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ToastProvider';

type RegisterForm = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export const Register = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { control, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>();

  const onSubmit = async (data: RegisterForm) => {
    try {
      const { confirmPassword, ...payload } = data;
      const res = await fetch('https://backendrecipes.reimii.com/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = body?.message || 'No se pudo registrar';
        toast.showToast(msg, 'error');
        return;
      }

      toast.showToast(`Usuario ${body.username} registrado`, 'success');
      navigate('/login');
    } catch (err) {
      console.error(err);
      toast.showToast('Error al conectar con el servidor', 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <h2 className="text-heading">Registro</h2>

      <Controller
        name="username"
        control={control}
        rules={{ required: 'Nombre de usuario requerido' }}
        render={({ field }) => (
          <>
            <input {...field} placeholder="Nombre de usuario" className="input" />
            {errors.username && <p className="text-error">{errors.username.message}</p>}
          </>
        )}
      />

      <Controller
        name="email"
        control={control}
        rules={{
          required: 'Email requerido',
          pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email inválido' },
        }}
        render={({ field }) => (
          <>
            <input {...field} placeholder="Email" className="input" />
            {errors.email && <p className="text-error">{errors.email.message}</p>}
          </>
        )}
      />

      <Controller
        name="password"
        control={control}
        rules={{ required: 'Contraseña requerida' }}
        render={({ field }) => (
          <>
            <input {...field} type="password" placeholder="Contraseña" className="input" />
            {errors.password && <p className="text-error">{errors.password.message}</p>}
          </>
        )}
      />

      <Controller
        name="confirmPassword"
        control={control}
        rules={{
          required: 'Confirma tu contraseña',
          validate: (value) => value === watch('password') || 'Las contraseñas no coinciden',
        }}
        render={({ field }) => (
          <>
            <input {...field} type="password" placeholder="Confirmar contraseña" className="input" />
            {errors.confirmPassword && <p className="text-error">{errors.confirmPassword.message}</p>}
          </>
        )}
      />

      <button type="submit" className="btn btn-primary mt-2">Registrarse</button>
    </form>
  );
};
