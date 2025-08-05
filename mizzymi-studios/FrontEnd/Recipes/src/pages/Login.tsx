import { useForm, Controller } from 'react-hook-form';
import { useAppDispatch } from '../hooks/useRedux';
import { login } from '../features/auth/authSlice';
import { useNavigate } from 'react-router-dom';

type LoginForm = {
  email: string;
  password: string;
};

export const Login = () => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const onSubmit = async (data: LoginForm) => {
    try {
      await dispatch(login(data)).unwrap(); // espera que login sea un createAsyncThunk
      navigate('/');
    } catch {
      alert('Login failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <h2 className="text-heading">Iniciar sesión</h2>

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

      <Controller
        name="password"
        control={control}
        rules={{ required: 'Contraseña requerida' }}
        render={({ field }) => (
          <>
            <input
              {...field}
              type="password"
              placeholder="Contraseña"
              className="input"
            />
            {errors.password && <p className="text-error">{errors.password.message}</p>}
          </>
        )}
      />

      <button type="submit" className="btn btn-primary mt-2">
        Iniciar sesión
      </button>
    </form>
  );
};
