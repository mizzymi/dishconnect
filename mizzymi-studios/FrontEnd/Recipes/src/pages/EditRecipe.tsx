import { useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useParams, useNavigate } from 'react-router-dom';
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
import { ALLERGENS } from '../constants/allergens';
import { toCamelCaseFileName } from '../utils/strings';
import { useEditRecipe } from '../hooks';
import styles from './EditRecipe.module.css';

type FormValues = {
  title: string;
  description: string;
  difficulty: string;
  tags: string[]; 
  ingredients: string[]; 
  steps: { text: string }[]; 
  allergens: string[];
};

const difficultyOptions = ['Fácil', 'Media', 'Difícil'].map((d) => ({ value: d, label: d }));

export default function EditRecipe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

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

  const allergenOptions: AllergenOption[] = useMemo(
    () =>
      ALLERGENS.map((a) => ({
        id: a.id,
        label: a.es,
        iconSrc: `/allergy/${toCamelCaseFileName(a.es)}.png`,
      })),
    []
  );

  const {
    loading,
    submitting,
    imageFile,
    setImageFile,
    submitEdit,
  } = useEditRecipe<FormValues>({ id, form });

  if (loading) return <div className="loader" />;

  const w = form.watch();
  const disable =
    submitting ||
    !w.title?.trim() ||
    !w.description?.trim() ||
    !w.difficulty ||
    (Array.isArray(w.ingredients) && w.ingredients.filter(Boolean).length === 0) ||
    (Array.isArray(w.steps) && w.steps.every((s) => !(s?.text || '').trim()));

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(submitEdit)} className={styles.form}>
        <h2 className={styles.title}>Editar Receta</h2>

        <RHFTextField name="title" label="Título *" />
        <RHFTextAreaField name="description" label="Descripción *" rows={3} />
        <RHFSelectField name="difficulty" label="Dificultad *" options={difficultyOptions} />

        <RHFChipsField name="tags" label="Tags" placeholder="Etiquetas separadas por comas o Enter" />
        <RHFChipsField
          name="ingredients"
          label="Ingredientes *"
          placeholder="Ingredientes separados por comas o Enter"
        />

        <RHFAllergensField name="allergens" options={allergenOptions} />
        <RHFStepsField name="steps" />

        <ImageUpload value={imageFile} onChange={setImageFile} />

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.ghost}`}
            onClick={() => navigate(-1)}
          >
            Cancelar
          </button>
          <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={disable}>
            {submitting ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
