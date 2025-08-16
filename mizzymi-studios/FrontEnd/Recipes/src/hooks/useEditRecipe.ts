import { useCallback, useEffect, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import api from '../api/axios';

// Tipado mínimo del backend (ajusta si tienes tu Recipe en src/types)
type BackendRecipe = {
  _id: string;
  title: string;
  description: string;
  difficulty?: string;
  tags?: Array<string | { name: string }>;
  ingredients?: Array<string | { name: string }>;
  steps?: Array<string | { text: string }>;
  allergens?: string[];
  imageUrl?: string;
};

function toStrings(arr: Array<any> | undefined, key = 'name'): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => (typeof item === 'string' ? item : item?.[key] ?? ''))
    .filter((s: string) => !!s);
}

function stepsToObjects(steps: Array<any> | undefined): { text: string }[] {
  if (!Array.isArray(steps)) return [{ text: '' }];
  const list = steps.map((s) => (typeof s === 'string' ? { text: s } : { text: s?.text ?? '' }));
  return list.length ? list : [{ text: '' }];
}

type Args<TFormValues extends FieldValues> = {
  id?: string;
  form: UseFormReturn<TFormValues>;
};

export function useEditRecipe<TFormValues extends {
  title: string;
  description: string;
  difficulty: string;
  tags: string[];
  ingredients: string[];
  steps: { text: string }[];
  allergens: string[];
}>({ id, form }: Args<TFormValues>) {
  const { reset, getValues } = form;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get(`/recipes/${id}`);
        const r: BackendRecipe = res.data;

        const defaults = {
          title: r.title || '',
          description: r.description || '',
          difficulty: r.difficulty || 'Fácil',
          tags: toStrings(r.tags),
          ingredients: toStrings(r.ingredients),
          steps: stepsToObjects(r.steps),
          allergens: Array.isArray(r.allergens) ? r.allergens : [],
        } as unknown as TFormValues;

        if (mounted) reset(defaults);
      } catch (e) {
        console.error('No se pudo cargar la receta', e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, reset]);

  // Submit edición
  const submitEdit = useCallback(async (data: TFormValues) => {
    setSubmitting(true);
    try {
      const cleanedIngredients = (data.ingredients || []).map((s) => s.trim()).filter(Boolean);
      const cleanedSteps = (data.steps || [])
        .map((s) => (s?.text || '').trim())
        .filter(Boolean);

      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('description', data.description);
      formData.append('difficulty', data.difficulty);
      formData.append('tags', JSON.stringify(data.tags || []));
      formData.append('ingredients', JSON.stringify(cleanedIngredients));
      formData.append('steps', JSON.stringify(cleanedSteps));
      formData.append('allergens', JSON.stringify(data.allergens || []));
      if (imageFile) formData.append('image', imageFile);

      await api.put(`/recipes/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } catch (e) {
      console.error('No se pudo guardar', e);
    } finally {
      setSubmitting(false);
    }
  }, [getValues, id, imageFile]);

  return { loading, submitting, imageFile, setImageFile, submitEdit };
}
