import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from './useRedux';
import { login } from '../features';
import { enablePush } from '../push/enablePush';
import { useToast } from '../components/ToastProvider';

export type LoginFormValues = { email: string; password: string };

export function useLoginForm() {
  const form = useForm<LoginFormValues>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = useCallback(async (data: LoginFormValues) => {
    setSubmitting(true);
    try {
      const result = await dispatch(login(data)).unwrap() as { token?: string };

      const token = result?.token ?? localStorage.getItem('token') ?? '';
      if (token) {
        try {
          await enablePush(token);
        } catch {
        }
      }

      toast.showToast('¡Bienvenido!', 'success');
      navigate('/');
    } catch (e: any) {
      const msg = e?.message || 'No se pudo iniciar sesión';
      toast.showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }, [dispatch, navigate, toast]);

  return { form, onSubmit, submitting };
}
