import { useForm, Controller } from 'react-hook-form';
import { useAppDispatch } from '../hooks/useRedux';
import { login } from '../features/auth/authSlice';
import { useNavigate } from 'react-router-dom';
import { enablePush } from '../push/enablePush';
import { useToast } from '../components/ToastProvider';

type LoginForm = { email: string; password: string };

export const Login = () => {
  const { control, handleSubmit, formState: { errors } } = useForm<LoginForm>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const onSubmit = async (data: LoginForm) => {
  try {
    const res = await dispatch(login(data)).unwrap();
    // Obtén el token del payload o del localStorage (fallback)
    const token = res?.token || localStorage.getItem('token');
    if (token) {
      // Fire-and-forget sin setTimeout para mantener la gesture
      void enablePush(token).catch(() => {});
    }

    toast.showToast('¡Bienvenido!', 'success');
    navigate('/');
  } catch (e: any) {
    const msg = e?.message || 'No se pudo iniciar sesión';
    toast.showToast(msg, 'error');
  }
};

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2 mainlist">
      <h2 className="text-heading">Iniciar sesión</h2>

      <label>Email</label>
      <Controller
        name="email"
        control={control}
        rules={{ required: 'Email requerido' }}
        render={({ field }) => (
          <>
            <input {...field} placeholder="Email" className="input" />
            {errors.email && <p className="text-error">{errors.email.message}</p>}
          </>
        )}
      />

      <label>Contraseña</label>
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

      <button type="submit" className="btn btn-primary mt-2">Iniciar sesión</button>

      <p className="flexlaterl mt-2">
        ¿No tienes cuenta?
        <button type="button" className="btn-primary btn-friend" onClick={() => navigate('/register')}>
          Registrar
        </button>
      </p>
    </form>
  );
};
