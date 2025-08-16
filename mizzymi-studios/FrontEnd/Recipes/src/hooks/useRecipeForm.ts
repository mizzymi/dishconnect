import { useForm, useFieldArray } from 'react-hook-form';
import type { RecipeFormValues } from '../types';

export const difficulties: RecipeFormValues['difficulty'][] = ['Fácil', 'Media', 'Difícil'];

export function useRecipeForm() {
  const form = useForm<RecipeFormValues>({
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'Fácil',
      tags: [],
      ingredients: [],
      steps: [{ text: '' }],
      allergens: [],
    },
    mode: 'onBlur',
  });

  const stepsArray = useFieldArray({
    control: form.control,
    name: 'steps',
  });

  return { ...form, stepsArray };
}
