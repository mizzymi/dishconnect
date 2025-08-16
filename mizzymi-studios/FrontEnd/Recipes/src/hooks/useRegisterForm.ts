import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ToastProvider';

export type RegisterFormValues = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export function useRegisterForm() {
  const form = useForm<RegisterFormValues>();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = useCallback(async (data: RegisterFormValues) => {
    setSubmitting(true);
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
    } finally {
      setSubmitting(false);
    }
  }, [navigate, toast]);

  return { form, onSubmit, submitting };
}
