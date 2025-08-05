import { useForm, Controller } from 'react-hook-form';

type RegisterForm = {
  username: string;
  email: string;
  password: string;
};

export const Register = () => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>();

  const onSubmit = (data: RegisterForm) => {
    console.log('Register:', data);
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
            {errors.username && (
              <p className="text-error">{errors.username.message}</p>
            )}
          </>
        )}
      />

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
            {errors.password && (
              <p className="text-error">{errors.password.message}</p>
            )}
          </>
        )}
      />

      <button type="submit" className="btn btn-primary mt-2">
        Registrarse
      </button>
    </form>
  );
};
