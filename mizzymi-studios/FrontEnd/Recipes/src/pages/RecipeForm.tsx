import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import {
  RHFTextField,
  RHFTextAreaField,
  RHFSelectField,
  RHFChipsField,
  RHFStepsField,
  RHFAllergensField,
  ImageUpload,
  type AllergenOption,
} from '../features';
import { toCamelCaseFileName } from '../utils/strings';
import { ALLERGENS } from '../constants/allergens';
import styles from './RecipeForm.module.css';

type FormValues = {
  title: string;
  description: string;
  difficulty: string;
  tags: string[];
  ingredients: string[];
  steps: { text: string }[];
  allergens: string[];
};

const difficultyOptions = ['Fácil', 'Media', 'Difícil'].map((d) => ({
  value: d,
  label: d,
}));

const allergenOptions: AllergenOption[] = ALLERGENS.map((a) => ({
  id: a.id,
  label: a.es,
  iconSrc: `/allergy/${toCamelCaseFileName(a.es)}.png`,
}));

export default function RecipeForm() {
  const form = useForm<FormValues>({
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

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = form.handleSubmit(async (data) => {
    setSubmitting(true);
    try {
      const cleanedIngredients = (data.ingredients || [])
        .map((s) => s.trim())
        .filter(Boolean);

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

      const res = await fetch('https://backendrecipes.reimii.com/api/recipes', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || 'No se pudo guardar la receta');
      }
      form.reset();
      setImageFile(null);
    } catch (err) {
      console.error('Error al guardar receta:', err);
    } finally {
      setSubmitting(false);
    }
  });
  const watch = form.watch();
  const minInvalid =
    !watch.title?.trim() ||
    !watch.description?.trim() ||
    !watch.difficulty ||
    (Array.isArray(watch.ingredients) && watch.ingredients.filter(Boolean).length === 0) ||
    (Array.isArray(watch.steps) && watch.steps.every((s) => !(s?.text || '').trim()));

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} className={styles.form}>
        <h2 className={styles.title}>Crear Receta</h2>

        <RHFTextField name="title" label="Título *" />
        <RHFTextAreaField name="description" label="Descripción *" rows={3} />
        <RHFSelectField name="difficulty" label="Dificultad *" options={difficultyOptions} />

        <RHFChipsField
          name="tags"
          label="Tags"
          placeholder="Etiquetas separadas por comas o Enter"
        />

        {/* Ingredientes como chips (strings). En el submit los normalizamos */}
        <RHFChipsField
          name="ingredients"
          label="Ingredientes *"
          placeholder="Ingredientes separados por comas o Enter"
        />

        <RHFAllergensField name="allergens" options={allergenOptions} />

        <RHFStepsField name="steps" />

        <ImageUpload value={imageFile} onChange={setImageFile} />

        <div className={styles.note}>
          Por favor, después de enviar espere a que se vacíe el formulario. Gracias.
        </div>

        <div className={styles.actions}>
          <button
            type="submit"
            className={`${styles.btn} ${styles.primary}`}
            disabled={submitting || minInvalid}
          >
            {submitting ? 'Enviando…' : 'Enviar Receta'}
          </button>
        </div>
      </form>
    </FormProvider>
  );
}